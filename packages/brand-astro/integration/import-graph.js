// The kit and core files a site reaches: start from the site's own imports of
// `#brand/*`, `@hmziq/brand-astro/*` and any alias that points into the kit (such
// as a legacy `$brand` Vite alias), then follow the kit's imports and core's
// exports (dist mapped back to src). Tailwind needs these as `@source` lines
// because it never reads the module graph.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { coreRoot, coreSrc, kitRoot, kitSrc, readJson, sitePackage } from "./paths.js";

/** Files whose imports are read. */
const CODE = new Set([".astro", ".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs", ".md", ".mdx", ".svelte", ".vue", ".css"]);
/** Files listed as class sources (CSS is imported, not scanned). */
const SOURCE = new Set([".astro", ".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs", ".svelte", ".vue", ".html"]);
const RESOLVE_EXT = [".ts", ".js", ".astro", ".mjs", ".tsx", ".mts", ".jsx"];
const SKIP_DIRS = new Set(["node_modules", ".astro", "dist", ".git", ".vercel", ".netlify"]);

/** Core modules that hold class strings for pieces; always listed. */
export const CORE_CLASS_MODULES = ["code-theme.ts", "recipes.ts", "tones.ts", "site.ts", "social.ts"];

const SPECIFIER =
  /(?:import|export)[^'"`;]*?from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|@import\s+(?:url\()?["']([^"']+)["']|(?<![@\w.])import\s+["']([^"']+)["']/g;

/** @param {string} text @returns {string[]} */
export function specifiersOf(text) {
  /** @type {string[]} */
  const found = [];
  for (const match of text.matchAll(SPECIFIER)) {
    const spec = match[1] ?? match[2] ?? match[3] ?? match[4];
    if (spec) found.push(spec);
  }
  return found;
}

/** @param {string} dir @param {(file: string) => void} visit */
function walk(dir, visit) {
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

/** @param {string} base @returns {string | null} */
function resolveFile(base) {
  const candidates = [base, ...RESOLVE_EXT.map((ext) => base + ext), ...RESOLVE_EXT.map((ext) => join(base, `index${ext}`))];
  for (const file of candidates) if (existsSync(file) && statSync(file).isFile()) return file;
  // `./x.js` written for a `./x.ts` source.
  if (/\.m?js$/.test(base)) return resolveFile(base.replace(/\.m?js$/, ""));
  return null;
}

/** @type {Record<string, any> | null} */
let coreExports = null;

/**
 * A core export's source file: `./dist/x.js` maps to `src/x.ts`; other targets stay as they are.
 * @param {string} sub the part after `@hmziq/brand-core/`
 * @returns {string | null}
 */
export function coreFile(sub) {
  coreExports ??= readJson(join(coreRoot, "package.json")).exports ?? {};
  const exportsMap = /** @type {Record<string, any>} */ (coreExports);
  const key = `./${sub}`;
  /** @type {any} */
  let target = exportsMap[key];
  if (!target) {
    for (const [pattern, value] of Object.entries(exportsMap)) {
      if (!pattern.includes("*")) continue;
      const [head, tail] = pattern.split("*");
      if (key.startsWith(head) && key.endsWith(tail ?? "")) {
        const star = key.slice(head.length, key.length - (tail ?? "").length);
        target = typeof value === "string" ? value.replace("*", star) : value;
      }
    }
  }
  if (!target) return null;
  const path = typeof target === "string" ? target : (target.default ?? target.import);
  if (typeof path !== "string") return null;
  if (path.startsWith("./dist/")) return resolveFile(join(coreRoot, path.replace(/^\.\/dist\//, "src/").replace(/\.js$/, "")));
  return resolveFile(join(coreRoot, path));
}

/**
 * Where the site's `#brand/*` points: the kit's src (a bare `@hmziq/brand-astro/*`
 * target, or none) or a folder in the site (copy mode).
 * @param {string} root
 * @returns {string}
 */
function siteBrandTarget(root) {
  const target = sitePackage(root)?.imports?.["#brand/*"];
  const path = typeof target === "string" ? target : (target?.default ?? target?.import);
  if (typeof path === "string" && path.startsWith(".")) return resolve(root, path.replace(/\*.*$/, ""));
  return kitSrc;
}

/**
 * An alias the scanner follows from site files: a specifier prefix ("$brand") and the
 * folder it stands for (absolute). `$brand/x` and `$brand` itself both match.
 * @typedef {{ find: string; folder: string }} BrandAlias
 */

/**
 * The aliases among a Vite `resolve.alias` (object or array form) and the `aliases`
 * option that point into the kit or core; string `find`s only (a RegExp alias is skipped).
 * @param {{ root: string; vite?: unknown; extra?: Readonly<Record<string, string>> }} input
 * @returns {BrandAlias[]}
 */
export function brandAliases({ root, vite, extra = {} }) {
  /** @type {[string, string][]} */
  const pairs = [];
  if (Array.isArray(vite)) {
    for (const entry of vite) if (entry && typeof entry.find === "string" && typeof entry.replacement === "string") pairs.push([entry.find, entry.replacement]);
  } else if (vite && typeof vite === "object") {
    for (const [find, replacement] of Object.entries(vite)) if (typeof replacement === "string") pairs.push([find, replacement]);
  }
  for (const [find, folder] of Object.entries(extra)) pairs.push([find, folder]);
  /** @type {BrandAlias[]} */
  const found = [];
  for (const [rawFind, replacement] of pairs) {
    const find = rawFind.replace(/\/\*?$/, "");
    if (!find || find === "#brand" || find.startsWith("#brand/") || find.startsWith("@hmziq/")) continue;
    const path = replacement.startsWith("file:") ? fileURLToPath(replacement) : resolve(root, replacement.replace(/\/\*?$/, ""));
    let folder = path;
    try {
      folder = realpathSync(path);
    } catch {
      continue;
    }
    if (folder === kitRoot || folder.startsWith(kitRoot + sep) || folder === coreRoot || folder.startsWith(coreRoot + sep)) found.push({ find, folder });
  }
  // Longest prefix first, so "$brand/blocks" wins over "$brand".
  return found.toSorted((a, b) => b.find.length - a.find.length);
}

/**
 * The alias `spec` starts with, if any.
 * @param {string} spec
 * @param {readonly BrandAlias[]} aliases
 */
function matchAlias(spec, aliases) {
  return aliases.find((a) => spec === a.find || spec.startsWith(`${a.find}/`));
}

/**
 * Resolves one specifier seen in `from`, or null when it is outside the kit and core.
 * @param {string} spec
 * @param {string} from
 * @param {string} brandTarget
 * @param {readonly BrandAlias[]} [aliases]
 * @returns {string | null}
 */
function resolveSpecifier(spec, from, brandTarget, aliases = []) {
  const clean = spec.replace(/\?.*$/, "");
  const inKit = from.startsWith(kitRoot + sep);
  if (clean.startsWith("#brand/")) return resolveFile(join(inKit ? kitSrc : brandTarget, clean.slice("#brand/".length)));
  const alias = !inKit ? matchAlias(clean, aliases) : undefined;
  if (alias) return resolveFile(join(alias.folder, clean.slice(alias.find.length).replace(/^\//, "")));
  if (clean.startsWith("@hmziq/brand-astro/")) return resolveFile(join(kitSrc, clean.slice("@hmziq/brand-astro/".length)));
  if (clean.startsWith("@hmziq/brand-core/")) return coreFile(clean.slice("@hmziq/brand-core/".length));
  if (clean.startsWith(".")) return resolveFile(resolve(dirname(from), clean));
  return null;
}

/**
 * `extra` files are listed and followed; `roots` (such as the integration's own
 * routes) are only followed. `aliases` (from `brandAliases`) are followed from site files.
 * @param {{ root: string; srcDir: string; extra?: readonly string[]; roots?: readonly string[]; aliases?: readonly BrandAlias[] }} input
 * @returns {{ files: Set<string>; siteFiles: number }}
 */
export function brandGraph({ root, srcDir, extra = [], roots = [], aliases = [] }) {
  const brandTarget = siteBrandTarget(root);
  /** @type {Set<string>} */
  const files = new Set();
  /** @type {string[]} */
  const queue = [];
  const inLibrary = (/** @type {string} */ file) => file.startsWith(kitRoot + sep) || file.startsWith(coreRoot + sep);
  const add = (/** @type {string} */ file) => {
    if (files.has(file)) return;
    files.add(file);
    queue.push(file);
  };

  let siteFiles = 0;
  walk(srcDir, (file) => {
    siteFiles++;
    for (const spec of specifiersOf(readFileSync(file, "utf8"))) {
      if (!spec.startsWith("#brand/") && !spec.startsWith("@hmziq/") && !matchAlias(spec, aliases)) continue;
      const target = resolveSpecifier(spec, file, brandTarget, aliases);
      if (target && inLibrary(target)) add(target);
    }
  });
  for (const name of CORE_CLASS_MODULES) {
    const file = join(coreSrc, name);
    if (existsSync(file)) add(file);
  }
  walk(join(coreSrc, "markdown"), add);
  for (const file of extra) add(resolve(root, file));
  for (const file of roots) queue.push(file);

  while (queue.length) {
    const file = /** @type {string} */ (queue.pop());
    if (!CODE.has(extname(file)) || !existsSync(file)) continue;
    for (const spec of specifiersOf(readFileSync(file, "utf8"))) {
      const target = resolveSpecifier(spec, file, brandTarget);
      if (target && inLibrary(target)) add(target);
    }
  }
  for (const file of files) if (!SOURCE.has(extname(file)) && !extra.includes(file)) files.delete(file);
  return { files, siteFiles };
}

/**
 * One `@source` per file, relative to `dir`, sorted.
 * @param {Iterable<string>} files
 * @param {string} dir
 */
export function sourceLines(files, dir) {
  return [...files].map((file) => `@source "${relative(dir, file).split(sep).join("/")}";`).toSorted();
}
