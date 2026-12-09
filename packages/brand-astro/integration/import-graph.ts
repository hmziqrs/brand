import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { coreRoot, coreSrc, kitRoot, kitSrc, readJson, sitePackage } from "./paths.ts";
import type { ExportTarget } from "./types.ts";

const inFolder = (file: string, folder: string) => file === folder || file.startsWith(folder + sep);
const inLibrary = (file: string) => inFolder(file, kitRoot) || inFolder(file, coreRoot);

const CODE = new Set([".astro", ".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs", ".md", ".mdx", ".svelte", ".vue", ".css"]);
const SOURCE = new Set([".astro", ".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs", ".svelte", ".vue", ".html"]);
const RESOLVE_EXT = [".ts", ".js", ".astro", ".mjs", ".tsx", ".mts", ".jsx"];
const SKIP_DIRS = new Set(["node_modules", ".astro", "dist", ".git", ".vercel", ".netlify"]);

export const CORE_CLASS_MODULES = ["code-theme.ts", "recipes.ts", "tones.ts", "site.ts", "social.ts"];

const SPECIFIER =
  /(?:import|export)[^'"`;]*?from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|@import\s+(?:url\()?["']([^"']+)["']|(?<![@\w.])import\s+["']([^"']+)["']/g;

export function specifiersOf(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(SPECIFIER)) {
    const spec = match[1] ?? match[2] ?? match[3] ?? match[4];
    if (spec) found.push(spec);
  }
  return found;
}

function walk(dir: string, visit: (file: string) => void) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".") && name !== ".") continue;
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(path, visit);
    } else if (CODE.has(extname(name))) visit(path);
  }
}

function resolveFile(base: string): string | null {
  const candidates = [base, ...RESOLVE_EXT.map((ext) => base + ext), ...RESOLVE_EXT.map((ext) => join(base, `index${ext}`))];
  for (const file of candidates) if (existsSync(file) && statSync(file).isFile()) return file;
  if (/\.m?js$/.test(base)) return resolveFile(base.replace(/\.m?js$/, ""));
  return null;
}

let coreExports: Record<string, ExportTarget> | null = null;

function patternTarget(exportsMap: Record<string, ExportTarget>, key: string): ExportTarget | undefined {
  for (const [pattern, value] of Object.entries(exportsMap)) {
    if (!pattern.includes("*")) continue;
    const [head = "", tail = ""] = pattern.split("*");
    if (!key.startsWith(head) || !key.endsWith(tail)) continue;
    const star = key.slice(head.length, key.length - tail.length);
    return typeof value === "string" ? value.replace("*", star) : value;
  }
  return undefined;
}

export function coreFile(sub: string): string | null {
  const exportsMap = (coreExports ??= readJson(join(coreRoot, "package.json")).exports ?? {});
  const key = `./${sub}`;
  const target: ExportTarget | undefined = exportsMap[key] ?? patternTarget(exportsMap, key);
  if (!target) return null;
  const path = typeof target === "string" ? target : (target.default ?? target.import);
  if (typeof path !== "string") return null;
  if (path.startsWith("./dist/")) return resolveFile(join(coreRoot, path.replace(/^\.\/dist\//, "src/").replace(/\.js$/, "")));
  return resolveFile(join(coreRoot, path));
}

function siteBrandTarget(root: string): string {
  const target = sitePackage(root)?.imports?.["#brand/*"];
  const path = typeof target === "string" ? target : (target?.default ?? target?.import);
  if (typeof path === "string" && path.startsWith(".")) return resolve(root, path.replace(/\*.*$/, ""));
  return kitSrc;
}

export type BrandAlias = { find: string; folder: string }

const isAlias = (entry: unknown): entry is { find: string; replacement: string } =>
  typeof entry === "object" && entry !== null && "find" in entry && typeof entry.find === "string" && "replacement" in entry && typeof entry.replacement === "string";

function vitePairs(vite: unknown): [string, string][] {
  const pairs: [string, string][] = [];
  if (Array.isArray(vite)) {
    for (const entry of vite) if (isAlias(entry)) pairs.push([entry.find, entry.replacement]);
    return pairs;
  }
  if (vite && typeof vite === "object") {
    for (const [find, replacement] of Object.entries(vite)) if (typeof replacement === "string") pairs.push([find, replacement]);
  }
  return pairs;
}

function libraryFolder(root: string, replacement: string): string | undefined {
  const path = replacement.startsWith("file:") ? fileURLToPath(replacement) : resolve(root, replacement.replace(/\/\*?$/, ""));
  try {
    const folder = realpathSync(path);
    if (!inLibrary(folder)) return undefined;
    return folder;
  } catch {
    return undefined;
  }
}

export function brandAliases({ root, vite, extra = {} }: { root: string; vite?: unknown; extra?: Readonly<Record<string, string>> }): BrandAlias[] {
  const pairs = [...vitePairs(vite), ...Object.entries(extra)];
  const found: BrandAlias[] = [];
  for (const [rawFind, replacement] of pairs) {
    const find = rawFind.replace(/\/\*?$/, "");
    if (!find || find === "#brand" || find.startsWith("#brand/") || find.startsWith("@hmziqrs/")) continue;
    const folder = libraryFolder(root, replacement);
    if (folder) found.push({ find, folder });
  }
  return found.toSorted((a, b) => b.find.length - a.find.length);
}

function matchAlias(spec: string, aliases: readonly BrandAlias[]) {
  return aliases.find((a) => spec === a.find || spec.startsWith(`${a.find}/`));
}

function resolveSpecifier(spec: string, from: string, brandTarget: string, aliases: readonly BrandAlias[] = []): string | null {
  const clean = spec.replace(/\?.*$/, "");
  const inKit = from.startsWith(kitRoot + sep);
  if (clean.startsWith("#brand/")) return resolveFile(join(inKit ? kitSrc : brandTarget, clean.slice("#brand/".length)));
  const alias = !inKit ? matchAlias(clean, aliases) : undefined;
  if (alias) return resolveFile(join(alias.folder, clean.slice(alias.find.length).replace(/^\//, "")));
  if (clean.startsWith("@hmziqrs/brand-astro/")) return resolveFile(join(kitSrc, clean.slice("@hmziqrs/brand-astro/".length)));
  if (clean.startsWith("@hmziqrs/brand-core/")) return coreFile(clean.slice("@hmziqrs/brand-core/".length));
  if (clean.startsWith(".")) return resolveFile(resolve(dirname(from), clean));
  return null;
}

function addSpecifiers(file: string, brandTarget: string, aliases: readonly BrandAlias[], add: (target: string) => void) {
  for (const spec of specifiersOf(readFileSync(file, "utf8"))) {
    if (!spec.startsWith("#brand/") && !spec.startsWith("@hmziqrs/") && !matchAlias(spec, aliases)) continue;
    const target = resolveSpecifier(spec, file, brandTarget, aliases);
    if (target && inLibrary(target)) add(target);
  }
}

function drainQueue(queue: string[], brandTarget: string, aliases: readonly BrandAlias[], add: (target: string) => void) {
  while (queue.length) {
    const file = queue.pop() as string;
    if (!CODE.has(extname(file)) || !existsSync(file)) continue;
    for (const spec of specifiersOf(readFileSync(file, "utf8"))) {
      const target = resolveSpecifier(spec, file, brandTarget, aliases);
      if (target && inLibrary(target)) add(target);
    }
  }
}

export function brandGraph({ root, srcDir, extra = [], roots = [], aliases = [] }: { root: string; srcDir: string; extra?: readonly string[]; roots?: readonly string[]; aliases?: readonly BrandAlias[] }): { files: Set<string>; siteFiles: number } {
  const brandTarget = siteBrandTarget(root);
  const files: Set<string> = new Set();
  const queue: string[] = [];
  const add = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    queue.push(file);
  };

  let siteFiles = 0;
  walk(srcDir, (file) => {
    siteFiles++;
    addSpecifiers(file, brandTarget, aliases, add);
  });
  for (const name of CORE_CLASS_MODULES) {
    const file = join(coreSrc, name);
    if (existsSync(file)) add(file);
  }
  walk(join(coreSrc, "markdown"), add);
  for (const file of extra) add(resolve(root, file));
  for (const file of roots) queue.push(file);

  drainQueue(queue, brandTarget, aliases, add);
  for (const file of files) if (!SOURCE.has(extname(file)) && !extra.includes(file)) files.delete(file);
  return { files, siteFiles };
}

export function sourceLines(files: Iterable<string>, dir: string) {
  return [...files].map((file) => `@source "${relative(dir, file).split(sep).join("/")}";`).toSorted();
}
