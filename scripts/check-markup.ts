// Fails when a piece renders different markup in the Svelte and Astro kits.
// usage: bun run check:markup [PieceName ...]
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSvelte } from "./markup/render-svelte.ts";
import { LIST_NAMES, normalize, type Lists } from "./markup/normalize.ts";

type Piece = { name: string; svelteFile: string; astroFile?: string };
type Fixture = { props: Record<string, unknown> };
type Rendered = string | { error: string };

const root = fileURLToPath(new URL("..", import.meta.url));
const roster: Piece[] = JSON.parse(readFileSync(join(root, "scripts/pieces.json"), "utf8")).pieces;
const args = process.argv.slice(2);
const extraAt = args.indexOf("--fixtures");
const extraPath = extraAt >= 0 ? args.splice(extraAt, 2)[1] : undefined;
const fixtures: Record<string, Fixture> = {
  ...JSON.parse(readFileSync(join(root, "scripts/markup-fixtures.json"), "utf8")).fixtures,
  ...(extraPath ? JSON.parse(readFileSync(extraPath, "utf8")).fixtures : {}),
};
const astroApp = join(root, "boilerplates/astro-app");
const vitestConfig = join(root, "scripts/markup/vitest.config.ts");
const MAX_DIFF_LINES = 60;

const requested = args;
const names = requested.length > 0 ? requested : Object.keys(fixtures);

type Target = { name: string; svelte: string; astro: string; props: Record<string, unknown> };

const failures = new Map<string, string>();
const targets: Target[] = [];

for (const name of names) {
	const piece = roster.find((entry) => entry.name === name);
	const fixture = fixtures[name];
	if (!piece) {
		failures.set(name, "not in scripts/pieces.json");
		continue;
	}
	if (!fixture) {
		failures.set(name, "no fixture in scripts/markup-fixtures.json");
		continue;
	}
	const svelte = join(root, "packages/brand-svelte/src/lib", piece.svelteFile);
	const astro = join(root, "packages/brand-astro/src", piece.astroFile ?? piece.svelteFile.replace(/\.svelte$/, ".astro"));
	if (!existsSync(svelte)) failures.set(name, `missing svelte file ${svelte}`);
	else if (!existsSync(astro)) failures.set(name, `missing astro file ${astro}`);
	else targets.push({ name, svelte, astro, props: fixture.props });
}

async function renderAstro(all: Target[]): Promise<Map<string, Rendered>> {
	const rendered = new Map<string, Rendered>();
	if (all.length === 0) return rendered;
	const dir = join(tmpdir(), `brand-markup-${process.pid}`);
	mkdirSync(dir, { recursive: true });
	try {
		const jobs = join(dir, "jobs.json");
		const out = join(dir, "out.json");
		writeFileSync(jobs, JSON.stringify(all.map(({ name, astro, props }) => ({ name, file: astro, props }))));
		const proc = Bun.spawn(["bunx", "vitest@5.0.3", "run", "--config", vitestConfig], {
			cwd: astroApp,
			env: { ...process.env, MARKUP_JOBS: jobs, MARKUP_OUT: out },
			stdout: "pipe",
			stderr: "pipe",
		});
		const [stdout, stderr] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
		const code = await proc.exited;
		if (!existsSync(out)) {
			const tail = `${stdout}\n${stderr}`.trim().split("\n").slice(-20).join("\n");
			throw new Error(`vitest exited ${code} without writing output\n${tail}`);
		}
		const results: Record<string, Rendered> = JSON.parse(readFileSync(out, "utf8"));
		for (const [name, html] of Object.entries(results)) rendered.set(name, html);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
	return rendered;
}

function lineDiff(svelte: string[], astro: string[]): string[] {
	const n = svelte.length;
	const m = astro.length;
	const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
	for (let i = n - 1; i >= 0; i--)
		for (let j = m - 1; j >= 0; j--)
			lcs[i][j] = svelte[i] === astro[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
	const lines: string[] = [];
	let i = 0;
	let j = 0;
	while (i < n || j < m) {
		if (i < n && j < m && svelte[i] === astro[j]) {
			i++;
			j++;
		} else if (j < m && (i >= n || lcs[i][j + 1] >= lcs[i + 1][j])) {
			lines.push(`+ astro ${astro[j++]}`);
		} else {
			lines.push(`- svelte ${svelte[i++]}`);
		}
	}
	return lines;
}

function compare(svelteHtml: string, astroHtml: string): { drifted: string[]; body: string[] } {
	const svelte: Lists = normalize(svelteHtml);
	const astro: Lists = normalize(astroHtml);
	const drifted: string[] = [];
	const body: string[] = [];
	for (const list of LIST_NAMES) {
		const diff = lineDiff(svelte[list], astro[list]);
		if (diff.length === 0) continue;
		drifted.push(list);
		body.push(`  ${list}`);
		const shown = diff.slice(0, MAX_DIFF_LINES);
		body.push(...shown);
		if (diff.length > shown.length) body.push(`  ... ${diff.length - shown.length} more`);
	}
	return { drifted, body };
}

const astroRendered = await renderAstro(targets).catch((error: Error) => {
	for (const target of targets) failures.set(target.name, `astro render: ${error.message.split("\n")[0]}`);
	console.log(error.message);
	return new Map<string, Rendered>();
});

let ok = 0;
const total = names.length;
for (const name of names) {
	if (failures.has(name)) {
		console.log(`error ${name}: ${failures.get(name)}`);
		continue;
	}
	const target = targets.find((entry) => entry.name === name);
	if (!target) continue;
	let svelteHtml: Rendered;
	try {
		svelteHtml = await renderSvelte(target.svelte, target.props);
	} catch (error) {
		svelteHtml = { error: error instanceof Error ? error.message : String(error) };
	}
	const astroHtml = astroRendered.get(name) ?? { error: "no astro output" };
	const renderErrors = [
		typeof svelteHtml === "string" ? null : `svelte: ${svelteHtml.error.split("\n")[0]}`,
		typeof astroHtml === "string" ? null : `astro: ${astroHtml.error.split("\n")[0]}`,
	].filter(Boolean);
	if (renderErrors.length > 0) {
		console.log(`error ${name}: ${renderErrors.join("; ")}`);
		continue;
	}
	const { drifted, body } = compare(svelteHtml as string, astroHtml as string);
	if (drifted.length === 0) {
		ok++;
		console.log(`ok ${name}`);
		continue;
	}
	console.log(`drift ${name}: ${drifted.join(", ")}`);
	for (const line of body) console.log(line);
}

console.log(`markup: ${ok}/${total} pieces match`);
process.exitCode = ok === total ? 0 : 1;
