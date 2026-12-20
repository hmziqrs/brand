import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const shown = (file: string): string => {
  const rel = relative(process.cwd(), file);
  return rel && !rel.startsWith("..") ? rel : file;
};

const stage = "dist.next";
const retired = "dist.old";

type Target = { name: string; dir: string; inputs: readonly string[]; steps: readonly (readonly string[])[] };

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
  },
];

const hashFile = (target: Target): string => join(target.dir, "dist", ".source-hash");
const lockFile = (target: Target): string => join(target.dir, "node_modules", ".build-lock");

function* files(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else yield path;
  }
}

export function sourceHash(target: Target): string {
  const found = target.inputs.flatMap((input) => {
    const path = join(target.dir, input);
    const stats = statSync(path, { throwIfNoEntry: false });
    if (stats === undefined) return [];
    return stats.isDirectory() ? [...files(path)] : [path];
  });
  const inputs = found
    .map((file) => [relative(target.dir, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const hash = createHash("sha256");
  for (const [name, file] of inputs) {
    hash.update(name).update("\0").update(readFileSync(file)).update("\0");
  }
  return hash.digest("hex");
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function lock(target: Target): () => void {
  mkdirSync(join(target.dir, "node_modules"), { recursive: true });
  const pause = new Int32Array(new SharedArrayBuffer(4));
  const deadline = Date.now() + 120_000;
  for (;;) {
    try {
      writeFileSync(lockFile(target), String(process.pid), { flag: "wx" });
      return () => rmSync(lockFile(target), { force: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    if (Date.now() > deadline) throw new Error(`Timed out waiting for build lock ${lockFile(target)}`);
    let holder: number;
    try {
      holder = Number(readFileSync(lockFile(target), "utf8"));
    } catch {
      continue;
    }
    const orphan =
      holder > 0
        ? !alive(holder)
        : Date.now() - (statSync(lockFile(target), { throwIfNoEntry: false })?.mtimeMs ?? Date.now()) > 10_000;
    if (orphan) rmSync(lockFile(target), { force: true });
    else Atomics.wait(pause, 0, 0, 200);
  }
}

function stamped(target: Target): { want: string; have: string; fresh: boolean } {
  const want = sourceHash(target);
  const have = existsSync(hashFile(target)) ? readFileSync(hashFile(target), "utf8").trim() : "";
  return { want, have, fresh: have === want && existsSync(join(target.dir, "dist")) };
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

function build(target: Target, force: boolean): number {
  const { want, have, fresh } = stamped(target);
  if (fresh && !force) return 0;
  console.log(`Building ${target.name} (${have ? "source changed" : "no build stamp"})...`);
  const staged = join(target.dir, stage);
  rmSync(staged, { recursive: true, force: true });
  for (const step of target.steps) {
    const result = spawnSync("bun", [...step], { cwd: target.dir, stdio: "inherit" });
    if (result.status !== 0) {
      rmSync(staged, { recursive: true, force: true });
      console.error(`${target.name} build failed.`);
      return result.status ?? 1;
    }
  }
  if (sourceHash(target) !== want) {
    rmSync(staged, { recursive: true, force: true });
    console.log(`${target.name} source changed during the build; kept the previous dist so the next run rebuilds.`);
    return 0;
  }
  writeFileSync(join(staged, ".source-hash"), `${want}\n`);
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

function ensureGenerated(): void {
  if (generatedDocs.some((path) => !existsSync(path))) {
    const result = spawnSync(process.execPath, [join(root, "scripts/docs/build.ts")], { cwd: root, stdio: "inherit" });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
  if (generatedRegistries.some((path) => !existsSync(path))) {
    const result = spawnSync(process.execPath, [join(root, "scripts/generate-registries.ts")], {
      cwd: root,
      stdio: "inherit",
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  const force = process.argv.includes("--force");
  if (!check) ensureGenerated();
  if (check) {
    const stale = targets.map((target) => ({ target, state: stamped(target) })).filter(({ state }) => !state.fresh);
    for (const { target, state } of stale) {
      console.error(
        `${target.name} dist is ${state.have ? "stale" : "missing or unstamped"}: run bun ${shown(fileURLToPath(import.meta.url))}`,
      );
    }
    process.exit(stale.length === 0 ? 0 : 1);
  }
  const only = process.argv.find((arg) => arg.startsWith("--only="))?.slice("--only=".length);
  const selected = only === undefined ? targets : targets.filter((target) => target.name.endsWith(`/${only}`));
  if (selected.length === 0) {
    console.error(`No build target named ${only}.`);
    process.exit(1);
  }
  for (const target of selected) {
    if (!force && stamped(target).fresh) continue;
    const release = lock(target);
    let status = 1;
    try {
      status = build(target, force);
    } finally {
      release();
    }
    if (status !== 0) process.exit(status);
  }
  const { compileI18n } = await import("./compile-i18n.ts");
  const compiled = await compileI18n({ force });
  if (compiled.length) console.log(`Compiled messages: ${compiled.join(", ")}`);
  process.exit(0);
}
