import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { coreDist, coreRoot, coreSources, coreSrc, kitRoot, kitSrc, readJson, sitePackage } from "./paths.ts";
import type { ExportTarget } from "./types.ts";

const inFolder = (file: string, folder: string) => file === folder || file.startsWith(folder + sep);
const inLibrary = (file: string) => inFolder(file, kitRoot) || inFolder(file, coreRoot);

const CODE = new Set([
  ".astro",
  ".ts",
  ".tsx",
  ".mts",
  ".js",
  ".jsx",
  ".mjs",
  ".md",
  ".mdx",
  ".svelte",
  ".vue",
  ".css",
]);
const SOURCE = new Set([".astro", ".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs", ".svelte", ".vue", ".html"]);
const RESOLVE_EXT = [".ts", ".js", ".astro", ".mjs", ".tsx", ".mts", ".jsx"];
const SKIP_DIRS = new Set(["node_modules", ".astro", "dist", "dist.next", "dist.old", ".git", ".vercel", ".netlify"]);

export const CORE_CLASS_MODULES = ["code-theme.ts", "recipes.ts", "tones.ts", "site.ts", "social.ts"];

const SPECIFIER =
  /(?:import|export)([^'"`;]*?)from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|@import\s+(?:url\()?["']([^"']+)["']|(?<![@\w.])import\s+["']([^"']+)["']/g;
const TYPE_ONLY = /^\s+type(?:\s*[{*]|\s+[\w$])/;
const REGEX_AFTER = new Set("(,=:[!&|?{};+-*%<>~^");
const MARKUP = new Set([".astro", ".svelte", ".vue", ".html", ".md", ".mdx"]);
const MARKUP_BLOCK = /<!--[\s\S]*?-->|(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2\s*>)/gi;
const FRONTMATTER = /^(\s*---)([\s\S]*?)(\n---)/;

type Lang = "js" | "css";

function quotedEnd(code: string, start: number): number {
  const quote = code[start];
  let i = start + 1;
  while (i < code.length && code[i] !== quote && code[i] !== "\n") i += code[i] === "\\" ? 2 : 1;
  return Math.min(i + 1, code.length);
}

function regexEnd(code: string, start: number): number {
  let inClass = false;
  for (let i = start + 1; i < code.length; i++) {
    const ch = code[i];
    if (ch === "\n") return -1;
    if (ch === "\\") i++;
    else if (ch === "[") inClass = true;
    else if (ch === "]") inClass = false;
    else if (ch === "/" && !inClass) return i + 1;
  }
  return -1;
}

type Scanner = { code: string; i: number; out: string[]; lang: Lang; last: string };

function skipComment(s: Scanner): boolean {
  if (s.code[s.i] !== "/") return false;
  const next = s.code[s.i + 1];
  if (next === "*") {
    const end = s.code.indexOf("*/", s.i + 2);
    s.i = end < 0 ? s.code.length : end + 2;
    s.out.push(" ");
    return true;
  }
  if (s.lang !== "js" || next !== "/") return false;
  const end = s.code.indexOf("\n", s.i);
  s.i = end < 0 ? s.code.length : end;
  return true;
}

function copyLiteral(s: Scanner): boolean {
  const ch = s.code[s.i] ?? "";
  let end = -1;
  if (ch === '"' || ch === "'") end = quotedEnd(s.code, s.i);
  else if (s.lang === "js" && ch === "/" && (s.last === "" || REGEX_AFTER.has(s.last))) end = regexEnd(s.code, s.i);
  if (end < 0) return false;
  s.out.push(s.code.slice(s.i, end));
  s.i = end;
  s.last = ch;
  return true;
}

function copyTemplate(s: Scanner): boolean {
  if (s.lang !== "js" || s.code[s.i] !== "`") return false;
  s.out.push("`");
  s.i++;
  while (s.i < s.code.length) {
    const ch = s.code[s.i];
    if (ch === "`") {
      s.out.push(ch);
      s.i++;
      break;
    }
    if (ch === "$" && s.code[s.i + 1] === "{") {
      s.out.push("${");
      s.i += 2;
      s.last = "{";
      scan(s, true);
      continue;
    }
    const step = ch === "\\" ? 2 : 1;
    s.out.push(s.code.slice(s.i, s.i + step));
    s.i += step;
  }
  s.last = "`";
  return true;
}

function scan(s: Scanner, untilBrace = false) {
  let depth = 0;
  while (s.i < s.code.length) {
    if (skipComment(s) || copyLiteral(s) || copyTemplate(s)) continue;
    const ch = s.code[s.i] as string;
    s.out.push(ch);
    s.i++;
    if (!/\s/.test(ch)) s.last = ch;
    if (!untilBrace) continue;
    if (ch === "{") depth++;
    else if (ch === "}" && depth-- === 0) return;
  }
}

function stripCode(code: string, lang: Lang): string {
  const s: Scanner = { code, i: 0, out: [], lang, last: "" };
  scan(s);
  return s.out.join("");
}

function stripMarkup(text: string): string {
  return text.replace(MARKUP_BLOCK, (block: string, open?: string, tag?: string, body?: string, close?: string) => {
    if (!open) return block.replace(/[^\n]/g, "");
    return open + stripCode(body ?? "", tag?.toLowerCase() === "style" ? "css" : "js") + close;
  });
}

export function stripComments(text: string, ext: string): string {
  if (ext === ".css") return stripCode(text, "css");
  if (!MARKUP.has(ext)) return stripCode(text, "js");
  const frontmatter = ext === ".astro" ? FRONTMATTER.exec(text) : null;
  if (!frontmatter) return stripMarkup(text);
  const [whole, open = "", body = "", close = ""] = frontmatter;
  return open + stripCode(body, "js") + close + stripMarkup(text.slice(whole.length));
}

export type ImportRef = { spec: string; names: string[] | null };

function namedList(clause: string): string[] | null {
  const list = /^\s*\{([^}]*)\}\s*$/.exec(clause);
  if (!list) return null;
  return (list[1] ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry && !/^type\s/.test(entry))
    .map((entry) => entry.split(/\s+as\s+/)[0] ?? entry);
}

export function importsOf(text: string, ext = ".ts"): ImportRef[] {
  const found: ImportRef[] = [];
  for (const match of stripComments(text, ext).matchAll(SPECIFIER)) {
    const clause = match[1];
    if (clause !== undefined) {
      if (TYPE_ONLY.test(clause)) continue;
      found.push({ spec: match[2] as string, names: namedList(clause) });
      continue;
    }
    const spec = match[3] ?? match[4] ?? match[5];
    if (spec) found.push({ spec, names: null });
  }
  return found;
}

export function specifiersOf(text: string, ext = ".ts"): string[] {
  return importsOf(text, ext).map((ref) => ref.spec);
}

function entryKind(
  entry: { isDirectory(): boolean; isFile(): boolean; isSymbolicLink(): boolean },
  path: string,
): "dir" | "file" | null {
  if (entry.isDirectory()) return "dir";
  if (entry.isFile()) return "file";
  if (!entry.isSymbolicLink()) return null;
  try {
    return statSync(path).isDirectory() ? "dir" : "file";
  } catch {
    return null;
  }
}

function walk(dir: string, visit: (file: string) => void) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const name = entry.name;
    if (name.startsWith(".") && name !== ".") continue;
    const path = join(dir, name);
    const kind = entryKind(entry, path);
    if (kind === "dir") {
      if (!SKIP_DIRS.has(name)) walk(path, visit);
    } else if (kind === "file" && CODE.has(extname(name))) {
      visit(path);
    }
  }
}

function resolveFile(base: string, cache?: Map<string, string | null>): string | null {
  if (cache?.has(base)) return cache.get(base) ?? null;
  let found: string | null = null;
  const candidates = [
    base,
    ...RESOLVE_EXT.map((ext) => base + ext),
    ...RESOLVE_EXT.map((ext) => join(base, `index${ext}`)),
  ];
  for (const file of candidates) {
    if (existsSync(file) && statSync(file).isFile()) {
      found = file;
      break;
    }
  }
  if (found === null && /\.m?js$/.test(base)) found = resolveFile(base.replace(/\.m?js$/, ""), cache);
  cache?.set(base, found);
  return found;
}

let coreExports: Record<string, ExportTarget> | null = null;

function substituteTarget(value: ExportTarget, star: string): ExportTarget {
  if (value === null) return null;
  if (typeof value === "string") return value.replace("*", star);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) if (typeof v === "string") out[k] = v.replace("*", star);
  return out;
}

function patternTarget(exportsMap: Record<string, ExportTarget>, key: string): ExportTarget | undefined {
  for (const [pattern, value] of Object.entries(exportsMap)) {
    if (!pattern.includes("*")) continue;
    const [head = "", tail = ""] = pattern.split("*");
    if (!key.startsWith(head) || !key.endsWith(tail)) continue;
    const star = key.slice(head.length, key.length - tail.length);
    return substituteTarget(value, star);
  }
  return undefined;
}

export function coreFile(sub: string, cache?: Map<string, string | null>): string | null {
  const exportsMap = (coreExports ??= readJson(join(coreRoot, "package.json")).exports ?? {});
  const key = `./${sub}`;
  const target: ExportTarget | undefined = exportsMap[key] ?? patternTarget(exportsMap, key);
  if (!target) return null;
  const path = typeof target === "string" ? target : (target.default ?? target.import);
  if (typeof path !== "string") return null;
  if (path.startsWith("./dist/")) {
    const srcFile = resolveFile(join(coreRoot, path.replace(/^\.\/dist\//, "src/").replace(/\.js$/, "")), cache);
    return srcFile ?? resolveFile(join(coreRoot, path), cache);
  }
  return resolveFile(join(coreRoot, path), cache);
}

function siteBrandTarget(root: string): string {
  const target = sitePackage(root)?.imports?.["#brand/*"];
  const path = typeof target === "string" ? target : (target?.default ?? target?.import);
  if (typeof path === "string" && path.startsWith(".")) return resolve(root, path.replace(/\*.*$/, ""));
  return kitSrc;
}

export type BrandAlias = { find: string; folder: string };

const isAlias = (entry: unknown): entry is { find: string; replacement: string } =>
  typeof entry === "object" &&
  entry !== null &&
  "find" in entry &&
  typeof entry.find === "string" &&
  "replacement" in entry &&
  typeof entry.replacement === "string";

function vitePairs(vite: unknown): [string, string][] {
  const pairs: [string, string][] = [];
  if (Array.isArray(vite)) {
    for (const entry of vite) if (isAlias(entry)) pairs.push([entry.find, entry.replacement]);
    return pairs;
  }
  if (vite && typeof vite === "object") {
    for (const [find, replacement] of Object.entries(vite))
      if (typeof replacement === "string") pairs.push([find, replacement]);
  }
  return pairs;
}

function libraryFolder(root: string, replacement: string): string | undefined {
  const path = replacement.startsWith("file:")
    ? fileURLToPath(replacement)
    : resolve(root, replacement.replace(/\/\*?$/, ""));
  try {
    const folder = realpathSync(path);
    if (!inLibrary(folder)) return undefined;
    return folder;
  } catch {
    return undefined;
  }
}

export function brandAliases({
  root,
  vite,
  extra = {},
}: {
  root: string;
  vite?: unknown;
  extra?: Readonly<Record<string, string>>;
}): BrandAlias[] {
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

function resolveSpecifier(
  spec: string,
  from: string,
  brandTarget: string,
  aliases: readonly BrandAlias[] = [],
  cache?: Map<string, string | null>,
): string | null {
  const clean = spec.replace(/\?.*$/, "");
  const inKit = from.startsWith(kitRoot + sep);
  if (clean.startsWith("#brand/"))
    return resolveFile(join(inKit ? kitSrc : brandTarget, clean.slice("#brand/".length)), cache);
  const alias = !inKit ? matchAlias(clean, aliases) : undefined;
  if (alias) return resolveFile(join(alias.folder, clean.slice(alias.find.length).replace(/^\//, "")), cache);
  if (clean === "@hmziqrs/brand-astro") return resolveFile(join(kitSrc, "index.ts"), cache);
  if (clean.startsWith("@hmziqrs/brand-astro/"))
    return resolveFile(join(kitSrc, clean.slice("@hmziqrs/brand-astro/".length)), cache);
  if (clean.startsWith("@hmziqrs/brand-core/")) return coreFile(clean.slice("@hmziqrs/brand-core/".length), cache);
  if (clean.startsWith(".")) return resolveFile(resolve(dirname(from), clean), cache);
  return null;
}

let barrel: { file: string; mtime: number; names: Map<string, string | null> } | null = null;

function exportedNames(clause: string): { name: string; type: boolean }[] {
  const list = /^\s*(type\s*)?\{([^}]*)\}\s*$/.exec(clause);
  if (!list) return [];
  return (list[2] ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => ({
      name:
        entry
          .split(/\s+as\s+/)
          .at(-1)
          ?.replace(/^type\s+/, "") ?? entry,
      type: Boolean(list[1]) || /^type\s/.test(entry),
    }));
}

export function barrelNames(file: string): Map<string, string | null> {
  const mtime = statSync(file).mtimeMs;
  if (barrel?.file === file && barrel.mtime === mtime) return barrel.names;
  const names: Map<string, string | null> = new Map();
  const text = stripComments(readFileSync(file, "utf8"), extname(file));
  for (const match of text.matchAll(SPECIFIER)) {
    const clause = match[1];
    if (clause === undefined || !match[0].startsWith("export")) continue;
    const exports = exportedNames(clause);
    const target = exports.some((entry) => !entry.type) ? resolveSpecifier(match[2] as string, file, kitSrc) : null;
    for (const entry of exports) names.set(entry.name, entry.type ? null : target);
  }
  barrel = { file, mtime, names };
  return names;
}

function barrelFiles(ref: ImportRef, target: string, from: string): string[] | null {
  if (!ref.names || target !== join(kitSrc, "index.ts") || from.startsWith(kitRoot + sep)) return null;
  const names = barrelNames(target);
  const files = ref.names.map((name) => names.get(name));
  if (files.some((entry) => entry === undefined)) return null;
  return files.filter((entry): entry is string => typeof entry === "string" && inLibrary(entry));
}

const isLibrarySpec = (spec: string, aliases: readonly BrandAlias[]) =>
  spec.startsWith("#brand/") || spec.startsWith("@hmziqrs/") || matchAlias(spec, aliases);

const isLocalTarget = (spec: string, target: string) =>
  spec.startsWith(".") && !target.split(sep).includes("node_modules");

const fileImportsCache = new Map<string, { mtimeMs: number; size: number; imports: ImportRef[] }>();

function cachedImportsOf(file: string): ImportRef[] {
  const stat = statSync(file);
  const hit = fileImportsCache.get(file);
  if (hit && hit.mtimeMs === stat.mtimeMs && hit.size === stat.size) return hit.imports;
  const imports = importsOf(readFileSync(file, "utf8"), extname(file));
  fileImportsCache.set(file, { mtimeMs: stat.mtimeMs, size: stat.size, imports });
  return imports;
}

type GraphContext = {
  brandTarget: string;
  aliases: readonly BrandAlias[];
  add: (target: string) => void;
  resolveCache: Map<string, string | null>;
};

function addImports(
  file: string,
  ctx: GraphContext,
  { siteOnly = false, extraTracked }: { siteOnly?: boolean; extraTracked?: Set<string> } = {},
) {
  const followLocal = extraTracked?.has(file) ?? false;
  for (const ref of cachedImportsOf(file)) {
    if (siteOnly && !isLibrarySpec(ref.spec, ctx.aliases)) continue;
    const target = resolveSpecifier(ref.spec, file, ctx.brandTarget, ctx.aliases, ctx.resolveCache);
    if (!target) continue;
    if (inLibrary(target)) {
      for (const entry of barrelFiles(ref, target, file) ?? [target]) ctx.add(entry);
    } else if (followLocal && isLocalTarget(ref.spec, target)) {
      extraTracked?.add(target);
      ctx.add(target);
    }
  }
}

function drainQueue(queue: string[], ctx: GraphContext, extraTracked: Set<string>) {
  while (queue.length) {
    const file = queue.pop() as string;
    if (!CODE.has(extname(file)) || !existsSync(file)) continue;
    addImports(file, ctx, { extraTracked });
  }
}

function addCoreClassModules(add: (target: string) => void) {
  for (const name of CORE_CLASS_MODULES) {
    const file = join(coreSources, coreSources === coreSrc ? name : name.replace(/\.ts$/, ".js"));
    if (existsSync(file)) add(file);
  }
  walk(join(coreSources, "markdown"), add);
  if (coreSources !== coreDist || !existsSync(coreDist)) return;
  for (const entry of readdirSync(coreDist)) {
    if (/^chunk-.*\.js$/.test(entry)) add(join(coreDist, entry));
  }
}

export function brandGraph({
  root,
  srcDir,
  extra = [],
  roots = [],
  aliases = [],
}: {
  root: string;
  srcDir: string;
  extra?: readonly string[];
  roots?: readonly string[];
  aliases?: readonly BrandAlias[];
}): { files: Set<string>; siteFiles: number } {
  const brandTarget = siteBrandTarget(root);
  const files: Set<string> = new Set();
  const queue: string[] = [];
  const add = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    queue.push(file);
  };
  const ctx: GraphContext = { brandTarget, aliases, add, resolveCache: new Map() };

  let siteFiles = 0;
  walk(srcDir, (file) => {
    siteFiles++;
    addImports(file, ctx, { siteOnly: true });
  });
  addCoreClassModules(add);
  const extraSet = new Set(extra.map((file) => resolve(root, file)));
  const extraTracked = new Set(extraSet);
  for (const file of extraSet) add(file);
  for (const file of roots) queue.push(file);

  drainQueue(queue, ctx, extraTracked);
  for (const file of files) if (!SOURCE.has(extname(file)) && !extraSet.has(file)) files.delete(file);
  return { files, siteFiles };
}

export function sourceLines(files: Iterable<string>, dir: string) {
  return [...files].map((file) => `@source "${relative(dir, file).split(sep).join("/")}";`).toSorted();
}
