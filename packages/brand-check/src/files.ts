import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import picomatch from "picomatch";
import type { Exemption, Rule, ScanCache } from "./types.ts";

export function createScanCache(): ScanCache {
  return {
    gitTop: new Map(),
    gitFiles: new Map(),
    changed: new Map(),
    files: new Map(),
    sourcesAt: new Map(),
  };
}

export const sourceExtensions = /\.(tsx?|css|astro|svelte)$/;
export const commentExtensions = /\.(?:[cm]?[jt]sx?|css|astro|svelte|html)$/;

export class MissingRootError extends Error {
  readonly code = "ENOENT";
  readonly missing: readonly string[];

  constructor(missing: readonly string[]) {
    super(`Scan root missing: ${missing.join(", ")}`);
    this.missing = missing;
  }
}

const defaultIgnores = new Set([
  "node_modules",
  "dist",
  "dist.next",
  "dist.old",
  "build",
  "coverage",
  ".astro",
  ".wrangler",
  ".svelte-kit",
  "paraglide",
  "vendor",
]);

const builtIgnores = new Set(["node_modules"]);

const ignored = (file: string, { root, ignores }: Walk): boolean => {
  const rel = relative(root, file);
  return rel.endsWith(".d.ts") || rel.split(sep).some((segment) => segment.startsWith(".") || ignores.has(segment));
};

export function collect(roots: readonly string[], accept: (file: string) => boolean, cwd: string): Promise<string[]> {
  return collectWithCache(roots, accept, { cwd });
}

export async function collectWithCache(
  roots: readonly string[],
  accept: (file: string) => boolean,
  options: { cwd: string; cache?: ScanCache; built?: boolean },
): Promise<string[]> {
  const ignores = options.built === true ? builtIgnores : defaultIgnores;
  const missing: string[] = [];
  const found: string[] = [];
  for (const root of roots.map((r) => resolve(options.cwd, r))) {
    const info = await stat(root).catch(() => null);
    if (info === null) missing.push(root);
    else if (info.isFile()) found.push(root);
    else await discover(root, { accept, out: found, root, ignores }, options.cache);
  }
  if (missing.length > 0) throw new MissingRootError(missing);
  return found;
}

type Walk = { accept: (file: string) => boolean; out: string[]; root: string; ignores: ReadonlySet<string> };

function cachedAncestorTop(dir: string, cache: ScanCache): string | null | undefined {
  for (const [knownDir, top] of cache.gitTop) {
    if (top !== null && (dir === top || dir.startsWith(`${top}${sep}`))) return top;
    if (top === null && dir === knownDir) return null;
  }
  return undefined;
}

export function gitTopOf(dir: string, cache?: ScanCache): string | null {
  if (cache !== undefined && cache.gitTop.has(dir)) return cache.gitTop.get(dir) ?? null;
  if (cache !== undefined) {
    const hit = cachedAncestorTop(dir, cache);
    if (hit !== undefined) {
      cache.gitTop.set(dir, hit);
      return hit;
    }
  }
  let top: string | null = null;
  try {
    top = git(dir, ["rev-parse", "--show-toplevel"]).trim();
  } catch {
    top = null;
  }
  cache?.gitTop.set(dir, top);
  return top;
}

function repoFilesOf(top: string, cache?: ScanCache): readonly string[] | null {
  if (cache !== undefined && cache.gitFiles.has(top)) return cache.gitFiles.get(top) ?? null;
  let files: readonly string[] | null = null;
  try {
    files = git(top, ["ls-files", "-co", "--exclude-standard", "-z"])
      .split("\0")
      .filter((name) => name !== "")
      .map((name) => resolve(top, name))
      .sort();
  } catch {
    files = null;
  }
  cache?.gitFiles.set(top, files);
  return files;
}

async function discover(root: string, state: Walk, cache?: ScanCache): Promise<void> {
  const names = gitNames(root, cache);
  if (names === null || names.length === 0) {
    await walk(root, state);
    return;
  }
  for (const file of names) {
    if (state.accept(file) && !ignored(file, state) && existsSync(file)) state.out.push(file);
  }
}

function lowerBound(all: readonly string[], target: string): number {
  let low = 0;
  let high = all.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if ((all[mid] ?? "") < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

function sliceUnder(all: readonly string[], root: string): string[] {
  const prefix = root.endsWith(sep) ? root : `${root}${sep}`;
  const out: string[] = [];
  for (let i = lowerBound(all, root); i < all.length; i++) {
    const file = all[i] ?? "";
    if (file === root || file.startsWith(prefix)) out.push(file);
    else if (file > prefix) break;
  }
  return out;
}

function gitNames(root: string, cache?: ScanCache): string[] | null {
  if (cache !== undefined) {
    const top = gitTopOf(root, cache);
    if (top === null) return null;
    const all = repoFilesOf(top, cache);
    if (all === null) return null;
    const under = sliceUnder(all, root);
    return under.length > 0 ? under : null;
  }
  if (ignoredRoot(root)) return null;
  try {
    return git(root, ["ls-files", "-co", "--exclude-standard", "-z"])
      .split("\0")
      .filter((name) => name !== "")
      .map((name) => resolve(root, name))
      .sort();
  } catch {
    return null;
  }
}

function ignoredRoot(root: string): boolean {
  try {
    git(root, ["check-ignore", "--no-index", "-q", "."]);
    return true;
  } catch {
    return false;
  }
}

async function isDirectory(
  path: string,
  entry: { isSymbolicLink(): boolean; isDirectory(): boolean },
): Promise<boolean> {
  if (!entry.isSymbolicLink()) return entry.isDirectory();
  return (await stat(path).catch(() => null))?.isDirectory() ?? false;
}

const selfIgnored = (dir: string): boolean => {
  const file = join(dir, ".gitignore");
  if (!existsSync(file)) return false;
  return readFileSync(file, "utf8")
    .split("\n")
    .some((rule) => rule.trim() === "*");
};

async function walk(dir: string, state: Walk): Promise<void> {
  if (dir !== state.root && selfIgnored(dir)) return;
  const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (ignored(path, state)) continue;
    if (await isDirectory(path, entry)) await walk(path, state);
    else if (state.accept(path)) state.out.push(path);
  }
}

export function exemption(exempt: Exemption | undefined, cwd: string): (file: string, rule: Rule) => boolean {
  if (exempt === undefined) return () => false;
  if (typeof exempt === "function") return exempt;
  if (exempt.length === 0) return () => false;
  const tests = exempt.map((glob) => {
    const negated = glob.startsWith("!");
    return { negated, match: picomatch(negated ? glob.slice(1) : glob, { dot: true }) };
  });
  return (file) => {
    const rel = toPosix(isAbsolute(file) ? relative(cwd, file) : file);
    const abs = toPosix(resolve(cwd, file));
    let out = false;
    for (const { negated, match } of tests) if (match(rel) || match(abs)) out = !negated;
    return out;
  };
}

const toPosix = (path: string): string => (sep === "/" ? path : path.split(sep).join("/"));

const git = (cwd: string, args: string[]): string =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 });

export function changedSince(rev: string, cwd: string, cache?: ScanCache): Set<string> {
  const key = `${cwd}\0${rev}`;
  const cached = cache?.changed.get(key);
  if (cached !== undefined) return cached;
  const top = gitTopOf(cwd, cache) ?? git(cwd, ["rev-parse", "--show-toplevel"]).trim();
  const names = [
    ...git(top, ["diff", "--name-only", "-z", rev, "--"]).split("\0"),
    ...git(top, ["ls-files", "-z", "--others", "--exclude-standard"]).split("\0"),
  ];
  const result = new Set(names.filter((name) => name !== "").map((name) => resolve(top, name)));
  cache?.changed.set(key, result);
  return result;
}

export function sourceAt(rev: string, file: string, cache?: ScanCache): string {
  const key = `${rev}\0${file}`;
  const cached = cache?.sourcesAt.get(key);
  if (cached !== undefined) return cached;
  let content = "";
  try {
    content = git(dirname(file), ["show", `${rev}:./${basename(file)}`]);
  } catch {
    content = "";
  }
  cache?.sourcesAt.set(key, content);
  return content;
}

const binCache = new Map<string, readonly string[]>();

function binTargets(dir: string): readonly string[] {
  const cached = binCache.get(dir);
  if (cached !== undefined) return cached;
  const pkgPath = join(dir, "package.json");
  let targets: readonly string[];
  if (existsSync(pkgPath)) {
    targets = readBinField(dir, pkgPath);
  } else {
    const parent = dirname(dir);
    targets = parent === dir ? [] : binTargets(parent);
  }
  binCache.set(dir, targets);
  return targets;
}

function readBinField(dir: string, pkgPath: string): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(readFileSync(pkgPath, "utf8"));
    if (typeof parsed !== "object" || parsed === null || !("bin" in parsed)) return [];
    const { bin } = parsed;
    if (typeof bin === "string") return [resolve(dir, bin)];
    if (typeof bin === "object" && bin !== null) {
      return Object.values(bin)
        .filter((v): v is string => typeof v === "string")
        .map((target) => resolve(dir, target));
    }
    return [];
  } catch {
    return [];
  }
}

export const isBin = (file: string): boolean => binTargets(dirname(file)).includes(file);

const lineOffsetsCache = new Map<string, number[]>();

function offsetsFor(source: string): number[] {
  const cached = lineOffsetsCache.get(source);
  if (cached !== undefined) return cached;
  const offsets: number[] = [];
  let at = source.indexOf("\n");
  while (at !== -1) {
    offsets.push(at);
    at = source.indexOf("\n", at + 1);
  }
  if (lineOffsetsCache.size >= 16) {
    const oldest = lineOffsetsCache.keys().next();
    if (oldest.done !== true) lineOffsetsCache.delete(oldest.value);
  }
  lineOffsetsCache.set(source, offsets);
  return offsets;
}

export function lineAt(source: string, index: number): number {
  const limit = Math.min(index, source.length);
  const offsets = offsetsFor(source);
  let low = 0;
  let high = offsets.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if ((offsets[mid] ?? 0) < limit) low = mid + 1;
    else high = mid;
  }
  return low + 1;
}
