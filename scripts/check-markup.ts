import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSvelte } from "./markup/render-svelte.ts";
import { markupFunction } from "../packages/brand-roster/markup-functions.ts";
import { LIST_NAMES, normalize, type Lists } from "./markup/normalize.ts";

type Piece = { name: string; svelteFile: string; astroFile?: string; props?: string };
type Fixture = {
  props?: Record<string, unknown>;
  slots?: Record<string, string>;
  functions?: Record<string, string>;
  skip?: string;
  expect?: string[];
};
type Rendered = string | { error: string };

const root = fileURLToPath(new URL("..", import.meta.url));
const roster: Piece[] = JSON.parse(readFileSync(join(root, "packages/brand-roster/pieces.json"), "utf8")).pieces;
const args = process.argv.slice(2);
const extraAt = args.indexOf("--fixtures");
const extraPath = extraAt >= 0 ? args.splice(extraAt, 2)[1] : undefined;
const fixtures: Record<string, Fixture> = {
  ...JSON.parse(readFileSync(join(root, "packages/brand-roster/markup-fixtures.json"), "utf8")).fixtures,
  ...(extraPath ? JSON.parse(readFileSync(extraPath, "utf8")).fixtures : {}),
};
const astroApp = join(root, "boilerplates/astro-app");
const astroRunner = join(root, "scripts/markup/render-astro.ts");
const MARKUP_CACHE_FILE = join(root, "apps/site/node_modules/.markup-pass-cache.json");
const MARKUP_INPUTS = [
  "packages/brand-roster/pieces.json",
  "packages/brand-roster/markup-fixtures.json",
  "packages/brand-roster/markup-functions.ts",
  "packages/brand-core/dist",
  "packages/brand-svelte/src/lib",
  "packages/brand-astro/src",
  "boilerplates/astro-app/src/site.ts",
  "scripts/markup",
  "scripts/check-markup.ts",
  "i18n/paraglide",
];
const MAX_DIFF_LINES = 60;

function walkInputFiles(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "test") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkInputFiles(full, out);
    else if (!entry.name.endsWith(".test.ts") && !entry.name.endsWith(".spec.ts")) out.push(full);
  }
}

function markupInputHash(): string {
  const files: string[] = [];
  for (const rel of MARKUP_INPUTS) {
    const full = join(root, rel);
    const stat = statSync(full, { throwIfNoEntry: false });
    if (!stat) continue;
    if (stat.isDirectory()) walkInputFiles(full, files);
    else files.push(full);
  }
  const sorted = files
    .map((file) => [relative(root, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const hash = createHash("sha256");
  for (const [label, file] of sorted) hash.update(label).update("\0").update(readFileSync(file)).update("\0");
  return hash.digest("hex");
}

const useCache = args.length === 0 && extraPath === undefined && process.env.BRAND_NO_CACHE !== "1";
const inputHash = useCache ? markupInputHash() : "";
if (useCache && existsSync(MARKUP_CACHE_FILE)) {
  try {
    const cached = JSON.parse(readFileSync(MARKUP_CACHE_FILE, "utf8")) as { hash: string; summary: string };
    if (cached.hash === inputHash) {
      console.log(`${cached.summary} (cached)`);
      process.exit(0);
    }
  } catch {}
}

const baseOf = (key: string): string => key.replace(/#.*$/, "");
const keys = Object.keys(fixtures);
const baseKeys = new Set(keys.map(baseOf));
const rosterByName = new Map(roster.map((entry) => [entry.name, entry]));
const requested = args;
const names = [
  ...new Set(
    requested.length > 0
      ? requested.flatMap((arg) => {
          const wanted = arg.toLowerCase();
          const hits = keys.filter((key) => key.toLowerCase() === wanted || baseOf(key).toLowerCase() === wanted);
          return hits.length > 0 ? hits : [arg];
        })
      : keys,
  ),
];
const skipped = new Map<string, string>();
if (requested.length === 0) {
  for (const piece of roster) if (piece.props && !baseKeys.has(piece.name)) names.push(piece.name);
}

type Target = {
  name: string;
  svelte: string;
  astro: string;
  props: Record<string, unknown>;
  slots: Record<string, string>;
  functions: Record<string, string>;
  expect: string[];
};

const failures = new Map<string, string>();
const targets: Target[] = [];
const astroOnly: Target[] = [];

for (const name of names) {
  const piece = rosterByName.get(baseOf(name));
  const fixture = fixtures[name];
  if (!piece) {
    failures.set(name, "not in packages/brand-roster/pieces.json");
    continue;
  }
  if (!fixture) {
    failures.set(name, "no fixture in packages/brand-roster/markup-fixtures.json");
    continue;
  }
  if (fixture.skip) {
    skipped.set(name, fixture.skip);
    if (fixture.expect?.length)
      astroOnly.push({
        name,
        svelte: "",
        astro: join(
          root,
          "packages/brand-astro/src",
          piece.astroFile ?? piece.svelteFile.replace(/\.svelte$/, ".astro"),
        ),
        props: fixture.props ?? {},
        slots: fixture.slots ?? {},
        functions: fixture.functions ?? {},
        expect: fixture.expect,
      });
    continue;
  }
  const svelte = join(root, "packages/brand-svelte/src/lib", piece.svelteFile);
  const astro = join(
    root,
    "packages/brand-astro/src",
    piece.astroFile ?? piece.svelteFile.replace(/\.svelte$/, ".astro"),
  );
  if (!existsSync(svelte)) failures.set(name, `missing svelte file ${svelte}`);
  else if (!existsSync(astro)) failures.set(name, `missing astro file ${astro}`);
  else
    targets.push({
      name,
      svelte,
      astro,
      props: fixture.props ?? {},
      slots: fixture.slots ?? {},
      functions: fixture.functions ?? {},
      expect: fixture.expect ?? [],
    });
}

async function renderAstro(all: Target[]): Promise<Map<string, Rendered>> {
  const rendered = new Map<string, Rendered>();
  if (all.length === 0) return rendered;
  const dir = join(tmpdir(), `brand-markup-${process.pid}`);
  mkdirSync(dir, { recursive: true });
  try {
    const jobs = join(dir, "jobs.json");
    const out = join(dir, "out.json");
    writeFileSync(
      jobs,
      JSON.stringify(
        all.map(({ name, astro, props, slots, functions }) => ({ name, file: astro, props, slots, functions })),
      ),
    );
    const proc = Bun.spawn(["bun", astroRunner], {
      cwd: astroApp,
      env: { ...process.env, MARKUP_JOBS: jobs, MARKUP_OUT: out },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
    const code = await proc.exited;
    if (!existsSync(out)) {
      const tail = `${stdout}\n${stderr}`.trim().split("\n").slice(-20).join("\n");
      throw new Error(`astro markup runner exited ${code} without writing output\n${tail}`);
    }
    const results: Record<string, Rendered> = JSON.parse(readFileSync(out, "utf8"));
    for (const [name, html] of Object.entries(results)) rendered.set(name, html);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return rendered;
}

function withFunctions(sources: Record<string, string>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(sources).map(([name, key]) => [name, markupFunction(key)]));
}

function sameLines(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false;
  return true;
}

function trimCommon(svelte: string[], astro: string[]): [string[], string[]] {
  let start = 0;
  let endA = svelte.length;
  let endB = astro.length;
  while (start < endA && start < endB && svelte[start] === astro[start]) start++;
  while (endA > start && endB > start && svelte[endA - 1] === astro[endB - 1]) {
    endA--;
    endB--;
  }
  return [svelte.slice(start, endA), astro.slice(start, endB)];
}

function lineDiff(svelte: string[], astro: string[]): string[] {
  if (sameLines(svelte, astro)) return [];
  const [a, b] = trimCommon(svelte, astro);
  const n = a.length;
  const m = b.length;
  const stride = m + 1;
  const lcs = new Uint32Array((n + 1) * stride);
  const cell = (r: number, c: number): number => lcs[r * stride + c] ?? 0;
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i * stride + j] = a[i] === b[j] ? cell(i + 1, j + 1) + 1 : Math.max(cell(i + 1, j), cell(i, j + 1));
  const lines: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      i++;
      j++;
    } else if (j < m && (i >= n || cell(i, j + 1) >= cell(i + 1, j))) {
      lines.push(`+ astro ${b[j++]}`);
    } else {
      lines.push(`- svelte ${a[i++]}`);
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

const astroPromise = renderAstro([...targets, ...astroOnly]).catch((error: Error) => {
  for (const target of targets) failures.set(target.name, `astro render: ${error.message.split("\n")[0]}`);
  console.log(error.message);
  return new Map<string, Rendered>();
});
const sveltePromise = Promise.all(
  targets.map(async (target): Promise<readonly [string, Rendered]> => {
    try {
      const html = await renderSvelte(
        target.svelte,
        { ...target.props, ...withFunctions(target.functions) },
        target.slots,
      );
      return [target.name, html];
    } catch (error) {
      return [target.name, { error: error instanceof Error ? error.message : String(error) }];
    }
  }),
).then((entries) => new Map(entries));
const [astroRendered, svelteRendered] = await Promise.all([astroPromise, sveltePromise]);

function checkAstroOnly(target: Target, html: Rendered | undefined): number {
  if (typeof html !== "string") {
    console.log(`error ${target.name}: ${typeof html === "object" ? html.error.split("\n")[0] : "no astro output"}`);
    return 0;
  }
  const missing = target.expect.filter((text) => !html.includes(text));
  for (const text of missing) console.log(`expect ${target.name}: astro html lacks ${text}`);
  if (missing.length > 0) return 0;
  console.log(`ok ${target.name} (astro only: ${skipped.get(target.name)})`);
  return 1;
}

let ok = 0;
const total = names.length - skipped.size + astroOnly.length;
const targetByName = new Map(targets.map((entry) => [entry.name, entry]));
const astroOnlyByName = new Map(astroOnly.map((entry) => [entry.name, entry]));
for (const name of names) {
  if (skipped.has(name)) {
    const only = astroOnlyByName.get(name);
    if (only) ok += checkAstroOnly(only, astroRendered.get(name));
    else console.log(`skip ${name}: ${skipped.get(name)}`);
    continue;
  }
  if (failures.has(name)) {
    console.log(`error ${name}: ${failures.get(name)}`);
    continue;
  }
  const target = targetByName.get(name);
  if (!target) continue;
  const svelteHtml = svelteRendered.get(name) ?? { error: "no svelte output" };
  const astroHtml = astroRendered.get(name) ?? { error: "no astro output" };
  const renderErrors = [
    typeof svelteHtml === "string" ? null : `svelte: ${svelteHtml.error.split("\n")[0]}`,
    typeof astroHtml === "string" ? null : `astro: ${astroHtml.error.split("\n")[0]}`,
  ].filter(Boolean);
  if (renderErrors.length > 0) {
    console.log(`error ${name}: ${renderErrors.join("; ")}`);
    continue;
  }
  const svelteText = svelteHtml as string;
  const astroText = astroHtml as string;
  const expectLines = [
    ...target.expect
      .filter((text) => !svelteText.includes(text))
      .map((text) => `expect ${name}: svelte html lacks ${text}`),
    ...target.expect
      .filter((text) => !astroText.includes(text))
      .map((text) => `expect ${name}: astro html lacks ${text}`),
  ];
  const { drifted, body } = compare(svelteText, astroText);
  if (drifted.length === 0 && expectLines.length === 0) {
    ok++;
    console.log(`ok ${name}`);
    continue;
  }
  for (const line of expectLines) console.log(line);
  if (drifted.length > 0) {
    console.log(`drift ${name}: ${drifted.join(", ")}`);
    for (const line of body) console.log(line);
  }
}

const summary = `markup: ${ok}/${total} pieces match${skipped.size ? `, ${skipped.size} skipped` : ""}`;
console.log(summary);
if (ok === total && useCache) {
  mkdirSync(dirname(MARKUP_CACHE_FILE), { recursive: true });
  writeFileSync(MARKUP_CACHE_FILE, JSON.stringify({ hash: inputHash, summary }));
}
process.exitCode = ok === total ? 0 : 1;
