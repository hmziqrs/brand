import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { coreRoot } from "./paths.ts";
import type { AstroIntegrationLogger } from "astro";

const coreInputs = [
  "src",
  "messages",
  "package.json",
  "tsconfig.json",
  "../../tsconfig.base.json",
  "tsdown.config.ts",
  "scripts/sync-assets.ts",
  "../../assets/fonts",
  "../../assets/social/source",
] as const;

const TEST_FILE = /\.(test|spec)\./;

function walk(dir: string, visit: (path: string, mtime: number) => void) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, visit);
    else visit(path, statSync(path).mtimeMs);
  }
}

function* hashFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* hashFiles(path);
    else if (!TEST_FILE.test(entry.name)) yield path;
  }
}

function coreInputList(): (readonly [string, string])[] {
  const found = coreInputs.flatMap((input) => {
    const path = join(coreRoot, input);
    const stats = statSync(path, { throwIfNoEntry: false });
    if (stats === undefined) return [];
    return stats.isDirectory() ? [...hashFiles(path)] : [path];
  });
  return found
    .map((file) => [relative(coreRoot, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

function coreToolSalt(): string {
  for (const base of [coreRoot, join(coreRoot, "../..")]) {
    const manifest = join(base, "node_modules", "tsdown", "package.json");
    if (!existsSync(manifest)) continue;
    try {
      const version = (JSON.parse(readFileSync(manifest, "utf8")) as { version?: string }).version ?? "";
      return `tsdown@${version}`;
    } catch {
      return "tsdown@";
    }
  }
  return "tsdown@";
}

function coreSourceStat(inputs: readonly (readonly [string, string])[], salt: string): string | undefined {
  const hash = createHash("sha256");
  if (salt) hash.update(salt).update("\0");
  for (const [name, file] of inputs) {
    const stats = statSync(file, { throwIfNoEntry: false });
    if (stats === undefined) return undefined;
    hash.update(name).update("\0").update(`${stats.size}:${stats.mtimeMs}`).update("\0");
  }
  return hash.digest("hex");
}

function coreSourceHash(inputs: readonly (readonly [string, string])[], salt: string): string {
  const hash = createHash("sha256");
  if (salt) hash.update(salt).update("\0");
  for (const [name, file] of inputs) hash.update(name).update("\0").update(readFileSync(file)).update("\0");
  return hash.digest("hex");
}

function hasNewerFile(dir: string, threshold: number): boolean {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (hasNewerFile(path, threshold)) return true;
      continue;
    }
    if (statSync(path).mtimeMs > threshold) return true;
  }
  return false;
}

function coreInputsNewerThan(threshold: number): boolean {
  for (const input of coreInputs) {
    const path = join(coreRoot, input);
    const stats = statSync(path, { throwIfNoEntry: false });
    if (stats === undefined) continue;
    if (stats.isDirectory()) {
      if (hasNewerFile(path, threshold)) return true;
    } else if (stats.mtimeMs > threshold) {
      return true;
    }
  }
  return false;
}

export function staleCore(
  options: { fast?: boolean } = {},
): { file: string } | { missing: true } | { hash: true } | null {
  if (coreRoot.split(sep).includes("node_modules")) return null;
  const src = join(coreRoot, "src");
  const dist = join(coreRoot, "dist");
  if (!existsSync(src)) return null;
  if (!existsSync(dist)) return { missing: true };
  const stamp = join(dist, ".source-hash");
  if (existsSync(stamp)) {
    if (options.fast && !coreInputsNewerThan(statSync(stamp).mtimeMs)) return null;
    const statStamp = join(dist, ".source-stat");
    const inputs = coreInputList();
    const salt = coreToolSalt();
    if (existsSync(statStamp)) {
      const recordedStat = readFileSync(statStamp, "utf8").trim();
      const currentStat = coreSourceStat(inputs, salt);
      if (currentStat !== undefined && recordedStat === currentStat) return null;
    }
    const recorded = readFileSync(stamp, "utf8").trim();
    return recorded === coreSourceHash(inputs, salt) ? null : { hash: true };
  }
  let built = Infinity;
  walk(dist, (path, mtime) => {
    if (extname(path) === ".js") built = Math.min(built, mtime);
  });
  if (built === Infinity) return { missing: true };
  let newest: { file: string; mtime: number } | null = null;
  walk(src, (path, mtime) => {
    if (extname(path) === ".ts" && mtime > built && (!newest || mtime > newest.mtime)) newest = { file: path, mtime };
  });
  return newest ? { file: (newest as { file: string }).file.slice(coreRoot.length + 1) } : null;
}

export function guardStaleCore({ command, logger }: { command: string; logger: AstroIntegrationLogger }) {
  if (process.env.BRAND_ALREADY_BUILT === "1") return;
  const stale = staleCore({ fast: command !== "build" });
  if (!stale) return;
  const what =
    "missing" in stale
      ? "@hmziqrs/brand-core has no dist/ build"
      : "hash" in stale
        ? "@hmziqrs/brand-core source changed after core was built"
        : `@hmziqrs/brand-core/${stale.file} changed after core was built`;
  const fix = "Run `bun run --filter @hmziqrs/brand-core build` (or `bun install`, which builds it).";
  if (command === "build") throw new Error(`${what}. ${fix}`);
  logger.warn(`${what}, so the site runs the old build. ${fix}`);
}
