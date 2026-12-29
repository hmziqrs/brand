import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const shown = (file: string): string => {
  const rel = relative(process.cwd(), file);
  return rel && !rel.startsWith("..") ? rel : file;
};

const stage = "dist.next";
const retired = "dist.old";

type Target = {
  name: string;
  dir: string;
  inputs: readonly string[];
  steps: readonly (readonly string[])[];
  cleanStaged?: (dir: string) => void;
};

const SVELTE_ALIAS_FILE = /\.(?:svelte|js|ts)$/;
const BRAND_ALIAS = /(["'])\$brand\/([^"']+)\1/g;

function cleanSvelteDir(rootDir: string, rewrite: boolean, dir = rootDir): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      cleanSvelteDir(rootDir, rewrite, path);
      continue;
    }
    if (TEST_FILE.test(entry.name)) {
      rmSync(path, { force: true });
      continue;
    }
    if (!rewrite || !SVELTE_ALIAS_FILE.test(entry.name)) continue;
    const text = readFileSync(path, "utf8");
    if (!text.includes("$brand/")) continue;
    const next = text.replace(BRAND_ALIAS, (_match, quote: string, subpath: string) => {
      const rel = relative(dirname(path), join(rootDir, subpath)).split(sep).join("/");
      return `${quote}${rel.startsWith(".") ? rel : `./${rel}`}${quote}`;
    });
    if (next !== text) writeFileSync(path, next);
  }
}

function cleanSvelteStaged(dir: string): void {
  // why: @sveltejs/package 4 rewrites only package.json #imports, not the $brand alias used for registry copies.
  cleanSvelteDir(join(dir, "src"), true);
  cleanSvelteDir(join(dir, "types"), true);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "src" || entry.name === "types") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) cleanSvelteDir(path, false);
    else if (TEST_FILE.test(entry.name)) rmSync(path, { force: true });
  }
}

const TEST_FILE = /\.(test|spec)\./;

const targets: readonly Target[] = [
  {
    name: "@hmziqrs/brand-core",
    dir: join(root, "packages/brand-core"),
    inputs: [
      "src",
      "package.json",
      "tsconfig.json",
      "../../tsconfig.base.json",
      "tsdown.config.ts",
      "scripts/sync-assets.ts",
      "../../assets/fonts",
      "../../assets/social/source",
    ],
    steps: [["scripts/sync-assets.ts"], ["x", "tsdown", "--out-dir", stage]],
  },
  {
    name: "@hmziqrs/brand-check",
    dir: join(root, "packages/brand-check"),
    inputs: [
      "src",
      "bin",
      "index.ts",
      "package.json",
      "tsconfig.json",
      "../../tsconfig.base.json",
      "tsdown.config.ts",
      "../brand-roster/cli-registry-families.json",
      "../brand-roster/cli-registry-index.json",
      "../brand-roster/cli-registry-pieces.json",
      "../brand-roster/cli-registry-pages.json",
      "../brand-roster/cli-registry-types.json",
      "../../skills",
    ],
    steps: [["x", "tsdown", "--out-dir", stage]],
  },
  {
    name: "@hmziqrs/brand-astro",
    dir: join(root, "packages/brand-astro"),
    inputs: ["integration", "package.json", "../../tsconfig.base.json", "tsdown.config.ts"],
    steps: [["x", "tsdown", "--out-dir", stage]],
  },
  {
    name: "@hmziqrs/brand-svelte",
    dir: join(root, "packages/brand-svelte"),
    inputs: ["src", "static", "package.json", "tsconfig.json", "vite.config.ts"],
    steps: [["x", "svelte-package", "-o", stage]],
    cleanStaged: cleanSvelteStaged,
  },
];

const hashFile = (target: Target): string => join(target.dir, "dist", ".source-hash");
const statFile = (target: Target): string => join(target.dir, "dist", ".source-stat");
const lockFile = (target: Target): string => join(target.dir, "node_modules", ".build-lock");

function* files(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else if (!TEST_FILE.test(entry.name)) yield path;
  }
}

function targetInputFiles(target: Target): (readonly [string, string])[] {
  const found = target.inputs.flatMap((input) => {
    const path = join(target.dir, input);
    const stats = statSync(path, { throwIfNoEntry: false });
    if (stats === undefined) return [];
    return stats.isDirectory() ? [...files(path)] : [path];
  });
  return found
    .map((file) => [relative(target.dir, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

function hashInputFiles(inputs: readonly (readonly [string, string])[]): string {
  const hash = createHash("sha256");
  for (const [name, file] of inputs) {
    hash.update(name).update("\0").update(readFileSync(file)).update("\0");
  }
  return hash.digest("hex");
}

function statInputFiles(inputs: readonly (readonly [string, string])[]): string | undefined {
  const hash = createHash("sha256");
  for (const [name, file] of inputs) {
    const stats = statSync(file, { throwIfNoEntry: false });
    if (stats === undefined) return undefined;
    hash.update(name).update("\0").update(`${stats.size}:${stats.mtimeMs}`).update("\0");
  }
  return hash.digest("hex");
}

export function sourceHash(target: Target): string {
  return hashInputFiles(targetInputFiles(target));
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function staleLock(file: string): boolean {
  let holder: number;
  try {
    holder = Number(readFileSync(file, "utf8"));
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT";
  }
  if (holder > 0) return !alive(holder);
  const mtime = statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? Date.now();
  return Date.now() - mtime > 10_000;
}

async function lock(target: Target): Promise<() => void> {
  mkdirSync(join(target.dir, "node_modules"), { recursive: true });
  const file = lockFile(target);
  const deadline = Date.now() + 120_000;
  for (;;) {
    try {
      writeFileSync(file, String(process.pid), { flag: "wx" });
      return () => rmSync(file, { force: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    if (Date.now() > deadline) throw new Error(`Timed out waiting for build lock ${file}`);
    if (staleLock(file)) rmSync(file, { force: true });
    else await Bun.sleep(200);
  }
}

type StampState = { want: string; have: string; fresh: boolean; stat?: string; statFresh: boolean };

function stamped(target: Target, fast: boolean): StampState {
  const distExists = existsSync(join(target.dir, "dist"));
  const have = distExists && existsSync(hashFile(target)) ? readFileSync(hashFile(target), "utf8").trim() : "";
  const inputs = targetInputFiles(target);
  const stat = statInputFiles(inputs);
  const haveStat = distExists && existsSync(statFile(target)) ? readFileSync(statFile(target), "utf8").trim() : "";
  const statFresh = distExists && have.length > 0 && stat !== undefined && haveStat === stat;
  if (fast && statFresh) return { want: have, have, fresh: true, stat, statFresh: true };
  const want = hashInputFiles(inputs);
  return { want, have, fresh: have === want && distExists, stat, statFresh };
}

function swap(target: Target): void {
  const dist = join(target.dir, "dist");
  const previous = join(target.dir, retired);
  rmSync(previous, { recursive: true, force: true });
  const hadDist = existsSync(dist);
  if (hadDist) renameSync(dist, previous);
  try {
    renameSync(join(target.dir, stage), dist);
  } catch (error) {
    if (hadDist) renameSync(previous, dist);
    throw error;
  }
  rmSync(previous, { recursive: true, force: true });
}

function resolveBinCommand(target: Target, step: readonly string[]): string[] {
  if (step[0] !== "x" || !step[1]) return ["bun", ...step];
  const local = join(target.dir, "node_modules/.bin", step[1]);
  if (existsSync(local)) return [local, ...step.slice(2)];
  const rootBin = join(root, "node_modules/.bin", step[1]);
  if (existsSync(rootBin)) return [rootBin, ...step.slice(2)];
  return ["bun", ...step];
}

async function runStep(target: Target, step: readonly string[]): Promise<number> {
  const proc = Bun.spawn(resolveBinCommand(target, step), { cwd: target.dir, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (stdout) process.stdout.write(stdout);
  if (stderr) process.stderr.write(stderr);
  return code;
}

function commitStage(target: Target, staged: string): number {
  try {
    swap(target);
  } catch (error) {
    rmSync(staged, { recursive: true, force: true });
    console.error(error);
    console.error(`${target.name} build failed.`);
    return 1;
  }
  console.log(`${target.name} is built.`);
  return 0;
}

async function build(target: Target, force: boolean, initial?: StampState): Promise<number> {
  const { want, have, fresh, stat, statFresh } = initial ?? stamped(target, !force);
  if (fresh && !force) {
    if (!statFresh && stat !== undefined) writeFileSync(statFile(target), `${stat}\n`);
    return 0;
  }
  console.log(`Building ${target.name} (${have ? "source changed" : "no build stamp"})...`);
  const staged = join(target.dir, stage);
  rmSync(staged, { recursive: true, force: true });
  for (const step of target.steps) {
    const code = await runStep(target, step);
    if (code !== 0) {
      rmSync(staged, { recursive: true, force: true });
      console.error(`${target.name} build failed.`);
      return code;
    }
  }
  const changedMidBuild =
    !force && stat !== undefined && statInputFiles(targetInputFiles(target)) !== stat && sourceHash(target) !== want;
  if (changedMidBuild) {
    rmSync(staged, { recursive: true, force: true });
    console.log(`${target.name} source changed during the build; kept the previous dist so the next run rebuilds.`);
    return 0;
  }
  target.cleanStaged?.(staged);
  writeFileSync(join(staged, ".source-hash"), `${want}\n`);
  if (stat !== undefined) writeFileSync(join(staged, ".source-stat"), `${stat}\n`);
  return commitStage(target, staged);
}

async function buildTarget(target: Target, force: boolean): Promise<number> {
  let initial: StampState | undefined;
  if (!force) {
    initial = stamped(target, true);
    if (initial.fresh) {
      if (!initial.statFresh && initial.stat !== undefined) writeFileSync(statFile(target), `${initial.stat}\n`);
      return 0;
    }
  }
  const release = await lock(target);
  try {
    return await build(target, force, initial);
  } finally {
    release();
  }
}

const generatedDocs = [
  join(root, "packages/brand-roster/registry.json"),
  join(root, "packages/brand-roster/cli-registry-families.json"),
  join(root, "packages/brand-roster/cli-registry-index.json"),
  join(root, "packages/brand-roster/cli-registry-pieces.json"),
  join(root, "packages/brand-roster/cli-registry-pages.json"),
  join(root, "packages/brand-roster/cli-registry-types.json"),
  join(root, "apps/site/src/data/props.json"),
  join(root, "apps/site/src/data/llms.txt"),
];
const generatedRegistries = [
  join(root, "packages/brand-svelte/registry.json"),
  join(root, "packages/brand-astro/registry.json"),
];

async function ensureGenerated(): Promise<void> {
  const jobs: string[] = [];
  if (generatedDocs.some((path) => !existsSync(path))) jobs.push(join(root, "scripts/docs/build.ts"));
  if (generatedRegistries.some((path) => !existsSync(path))) jobs.push(join(root, "scripts/generate-registries.ts"));
  if (jobs.length === 0) return;
  const codes = await Promise.all(
    jobs.map(
      (script) =>
        Bun.spawn([process.execPath, script], { cwd: root, stdin: "inherit", stdout: "inherit", stderr: "inherit" })
          .exited,
    ),
  );
  const failed = codes.find((code) => code !== 0);
  if (failed !== undefined) process.exit(failed);
}

function checkStale(): never {
  const stale = targets
    .map((target) => ({ target, state: stamped(target, false) }))
    .filter(({ state }) => !state.fresh);
  for (const { target, state } of stale) {
    const stateLabel = state.have ? "stale" : "missing or unstamped";
    console.error(`${target.name} dist is ${stateLabel}: run bun ${shown(fileURLToPath(import.meta.url))}`);
  }
  process.exit(stale.length === 0 ? 0 : 1);
}

async function runBuilds(selected: readonly Target[], force: boolean): Promise<void> {
  const core = selected.find((target) => target.name === "@hmziqrs/brand-core");
  const rest = selected.filter((target) => target.name !== "@hmziqrs/brand-core");
  if (core !== undefined) {
    const status = await buildTarget(core, force);
    if (status !== 0) process.exit(status);
  }
  const statuses = await Promise.all(rest.map((target) => buildTarget(target, force)));
  const failed = statuses.find((status) => status !== 0);
  if (failed !== undefined) process.exit(failed);
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  const force = process.argv.includes("--force");
  if (!check && !force && process.env.BRAND_ALREADY_BUILT === "1") process.exit(0);
  if (!check) await ensureGenerated();
  if (check) checkStale();
  const only = process.argv.find((arg) => arg.startsWith("--only="))?.slice("--only=".length);
  const selected = only === undefined ? targets : targets.filter((target) => target.name.endsWith(`/${only}`));
  if (selected.length === 0) {
    console.error(`No build target named ${only}.`);
    process.exit(1);
  }
  await runBuilds(selected, force);
  const { compileI18n } = await import("./compile-i18n.ts");
  const compiled = await compileI18n({ force });
  if (compiled.length) console.log(`Compiled messages: ${compiled.join(", ")}`);
  process.exit(0);
}
