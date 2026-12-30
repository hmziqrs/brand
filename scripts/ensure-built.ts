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
  dtsInputs?: readonly string[];
  toolPkg?: string;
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
      "messages",
      "package.json",
      "tsconfig.json",
      "../../tsconfig.base.json",
      "tsdown.config.ts",
      "scripts/sync-assets.ts",
      "../../assets/fonts",
      "../../assets/social/source",
    ],
    steps: [["scripts/sync-assets.ts"], ["x", "tsdown", "--out-dir", stage]],
    toolPkg: "tsdown",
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
      "../../patches",
    ],
    dtsInputs: ["../brand-core/dist"],
    toolPkg: "tsdown",
    steps: [["x", "tsdown", "--out-dir", stage]],
  },
  {
    name: "@hmziqrs/brand-astro",
    dir: join(root, "packages/brand-astro"),
    inputs: ["integration", "package.json", "../../tsconfig.base.json", "tsdown.config.ts"],
    dtsInputs: ["../brand-core/dist"],
    toolPkg: "tsdown",
    steps: [["x", "tsdown", "--out-dir", stage]],
  },
  {
    name: "@hmziqrs/brand-svelte",
    dir: join(root, "packages/brand-svelte"),
    inputs: ["src/lib", "static", "package.json", "tsconfig.json", "svelte.config.js", "vite.config.ts"],
    dtsInputs: ["../brand-core/dist"],
    toolPkg: "@sveltejs/package",
    steps: [
      ["x", "svelte-kit", "sync"],
      ["x", "svelte-package", "-o", stage],
    ],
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

function* dtsFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* dtsFiles(path);
    else if (entry.name.endsWith(".d.ts")) yield path;
  }
}

const toolVersionCache = new Map<string, string>();

function toolVersionOf(pkgName: string, dir: string): string {
  const key = `${dir}\0${pkgName}`;
  const cached = toolVersionCache.get(key);
  if (cached !== undefined) return cached;
  let version = "";
  for (const base of [dir, root]) {
    const manifest = join(base, "node_modules", pkgName, "package.json");
    if (existsSync(manifest)) {
      try {
        version = (JSON.parse(readFileSync(manifest, "utf8")) as { version?: string }).version ?? "";
        break;
      } catch {}
    }
  }
  toolVersionCache.set(key, version);
  return version;
}

function targetInputFiles(target: Target): (readonly [string, string])[] {
  const found = target.inputs.flatMap((input) => {
    const path = join(target.dir, input);
    const stats = statSync(path, { throwIfNoEntry: false });
    if (stats === undefined) return [];
    return stats.isDirectory() ? [...files(path)] : [path];
  });
  for (const dtsDir of target.dtsInputs ?? []) {
    const path = join(target.dir, dtsDir);
    if (existsSync(path)) found.push(...dtsFiles(path));
  }
  return found
    .map((file) => [relative(target.dir, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

function hashInputFiles(inputs: readonly (readonly [string, string])[], extra = ""): string {
  const hash = createHash("sha256");
  if (extra) hash.update(extra).update("\0");
  for (const [name, file] of inputs) {
    hash.update(name).update("\0").update(readFileSync(file)).update("\0");
  }
  return hash.digest("hex");
}

function statInputFiles(inputs: readonly (readonly [string, string])[], extra = ""): string | undefined {
  const hash = createHash("sha256");
  if (extra) hash.update(extra).update("\0");
  for (const [name, file] of inputs) {
    const stats = statSync(file, { throwIfNoEntry: false });
    if (stats === undefined) return undefined;
    hash.update(name).update("\0").update(`${stats.size}:${stats.mtimeMs}`).update("\0");
  }
  return hash.digest("hex");
}

function targetToolSalt(target: Target): string {
  return target.toolPkg ? `${target.toolPkg}@${toolVersionOf(target.toolPkg, target.dir)}` : "";
}

export function sourceHash(target: Target): string {
  return hashInputFiles(targetInputFiles(target), targetToolSalt(target));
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
  const salt = targetToolSalt(target);
  const stat = statInputFiles(inputs, salt);
  const haveStat = distExists && existsSync(statFile(target)) ? readFileSync(statFile(target), "utf8").trim() : "";
  const statFresh = distExists && have.length > 0 && stat !== undefined && haveStat === stat;
  if (fast && statFresh) return { want: have, have, fresh: true, stat, statFresh: true };
  const want = hashInputFiles(inputs, salt);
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

async function runBuildSteps(target: Target, staged: string): Promise<number> {
  for (const step of target.steps) {
    const code = await runStep(target, step);
    if (code !== 0) {
      rmSync(staged, { recursive: true, force: true });
      console.error(`${target.name} build failed.`);
      return code;
    }
  }
  return 0;
}

function sourceChangedMidBuild(target: Target, force: boolean, want: string, stat?: string): boolean {
  if (force || stat === undefined) return false;
  return statInputFiles(targetInputFiles(target), targetToolSalt(target)) !== stat && sourceHash(target) !== want;
}

async function build(target: Target, force: boolean, attempt = 0): Promise<number> {
  const { want, have, fresh, stat, statFresh } = stamped(target, !force);
  if (fresh && !force) {
    if (!statFresh && stat !== undefined) writeFileSync(statFile(target), `${stat}\n`);
    return 0;
  }
  console.log(`Building ${target.name} (${have ? "source changed" : "no build stamp"})...`);
  const staged = join(target.dir, stage);
  rmSync(staged, { recursive: true, force: true });
  const failed = await runBuildSteps(target, staged);
  if (failed !== 0) return failed;
  if (sourceChangedMidBuild(target, force, want, stat)) {
    rmSync(staged, { recursive: true, force: true });
    if (attempt < 1) {
      console.log(`${target.name} source changed during the build; retrying once.`);
      return build(target, force, attempt + 1);
    }
    console.error(`${target.name} source kept changing during the build; aborting instead of keeping a stale dist.`);
    return 1;
  }
  target.cleanStaged?.(staged);
  writeFileSync(join(staged, ".source-hash"), `${want}\n`);
  if (stat !== undefined) writeFileSync(join(staged, ".source-stat"), `${stat}\n`);
  return commitStage(target, staged);
}

async function buildTarget(target: Target, force: boolean): Promise<number> {
  if (!force) {
    const initial = stamped(target, true);
    if (initial.fresh) {
      if (!initial.statFresh && initial.stat !== undefined) writeFileSync(statFile(target), `${initial.stat}\n`);
      return 0;
    }
  }
  const release = await lock(target);
  try {
    return await build(target, force);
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

const buildCacheDir = join(root, "node_modules/.cache/brand-build");
const docsInputs = [
  "packages/brand-roster/pieces.json",
  "packages/brand-roster/families.json",
  "packages/brand-roster/docs.ts",
  "packages/brand-roster/keywords.ts",
  "packages/brand-core/src/props.ts",
  "packages/brand-core/src/props",
  "apps/site/src/demos",
  "scripts/docs",
] as const;
const registryInputs = [
  "packages/brand-roster/pieces.json",
  "packages/brand-roster/families.json",
  "packages/brand-astro/src",
  "packages/brand-svelte/src/lib",
  "scripts/generate-registries.ts",
  "scripts/registry-lib.ts",
] as const;

function repoStatHash(inputs: readonly string[]): string | undefined {
  const found = inputs.flatMap((input) => {
    const path = join(root, input);
    const stats = statSync(path, { throwIfNoEntry: false });
    if (stats === undefined) return [];
    return stats.isDirectory() ? [...files(path)] : [path];
  });
  const sorted = found
    .map((file) => [relative(root, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return statInputFiles(sorted);
}

function generatedStale(
  outputs: readonly string[],
  inputs: readonly string[],
  stampName: string,
): {
  stale: boolean;
  stampPath: string;
  stat?: string;
} {
  const stampPath = join(buildCacheDir, stampName);
  const stat = repoStatHash(inputs);
  if (outputs.some((path) => !existsSync(path))) return { stale: true, stampPath, stat };
  const recorded = existsSync(stampPath) ? readFileSync(stampPath, "utf8").trim() : "";
  if (recorded && stat !== undefined && recorded === stat) return { stale: false, stampPath, stat };
  if (!recorded && stat !== undefined) {
    mkdirSync(buildCacheDir, { recursive: true });
    writeFileSync(stampPath, `${stat}\n`);
    return { stale: false, stampPath, stat };
  }
  return { stale: true, stampPath, stat };
}

async function ensureGenerated(): Promise<void> {
  const docsState = generatedStale(generatedDocs, docsInputs, "docs.stat");
  const regState = generatedStale(generatedRegistries, registryInputs, "registries.stat");
  const jobs: { script: string; stampPath: string; stat?: string }[] = [];
  if (docsState.stale) jobs.push({ script: join(root, "scripts/docs/build.ts"), ...docsState });
  if (regState.stale) jobs.push({ script: join(root, "scripts/generate-registries.ts"), ...regState });
  if (jobs.length === 0) return;
  const codes = await Promise.all(
    jobs.map(
      ({ script }) =>
        Bun.spawn([process.execPath, script], { cwd: root, stdin: "inherit", stdout: "inherit", stderr: "inherit" })
          .exited,
    ),
  );
  const failed = codes.find((code) => code !== 0);
  if (failed !== undefined) process.exit(failed);
  mkdirSync(buildCacheDir, { recursive: true });
  for (const job of jobs) {
    if (job.stat !== undefined) writeFileSync(job.stampPath, `${job.stat}\n`);
  }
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

async function runBuilds(selected: readonly Target[], force: boolean): Promise<string[]> {
  const core = selected.find((target) => target.name === "@hmziqrs/brand-core");
  const svelte = selected.find((target) => target.name === "@hmziqrs/brand-svelte");
  const parallel = selected.filter(
    (target) => target.name !== "@hmziqrs/brand-core" && target.name !== "@hmziqrs/brand-svelte",
  );
  if (core !== undefined) {
    const status = await buildTarget(core, force);
    if (status !== 0) process.exit(status);
  }
  const { compileI18n } = await import("./compile-i18n.ts");
  const compileAll = selected.length === targets.length;
  const kitI18nPromise =
    svelte !== undefined || compileAll ? compileI18n({ force, only: ["kit"] }) : Promise.resolve([]);
  const sveltePromise =
    svelte !== undefined ? kitI18nPromise.then(() => buildTarget(svelte, force)) : Promise.resolve(0);
  const restI18nPromise = compileAll
    ? compileI18n({ force, only: ["svelte-app", "astro-app", "site"] })
    : Promise.resolve([]);
  const [statuses, svelteStatus, kitCompiled, restCompiled] = await Promise.all([
    Promise.all(parallel.map((target) => buildTarget(target, force))),
    sveltePromise,
    kitI18nPromise,
    restI18nPromise,
  ]);
  const failed = [...statuses, svelteStatus].find((status) => status !== 0);
  if (failed !== undefined) process.exit(failed);
  return [...kitCompiled, ...restCompiled];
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
  const compiled = await runBuilds(selected, force);
  if (compiled.length) console.log(`Compiled messages: ${compiled.join(", ")}`);
  process.exit(0);
}
