import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export type Scope = "component" | "demo";
export type Use = {
  file: string;
  line: number;
  scope: Scope;
  classes: string;
  source: string;
  preview?: { label: string; href: string };
};
export type TokenKind = "size" | "weight" | "tracking" | "leading" | "family";
export type TokenRow = {
  kind: TokenKind;
  token: string;
  value: string;
  defined: boolean;
  onScale: boolean;
  count: number;
  componentCount: number;
  demoCount: number;
  uses: Use[];
};
export type Combo = {
  key: string;
  size?: string;
  weight?: string;
  leading?: string;
  tracking?: string;
  count: number;
  componentCount: number;
  demoCount: number;
  uses: Use[];
};
export type TypeUsage = {
  generatedFrom: string[];
  rows: TokenRow[];
  combos: Combo[];
  totals: { files: number; elements: number };
};

type Piece = {
  name: string;
  group: string;
  svelte: string;
  astro: string;
  svelteFile: string;
  astroItem: string;
  astroFile?: string;
};
type Root = { dir: string; scope: Scope };
type Element = { line: number; classes: string; tokens: Map<TokenKind, string[]> };
type Preview = Use["preview"];

const root = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const env = (import.meta as { env?: { DEV?: boolean } }).env;
const dev = env?.DEV ?? true;
const storybook = dev ? "http://localhost:6007" : "/storybook";
const siteBase = dev ? "http://localhost:4323" : "";
const svelteApp = "http://localhost:5173";
const astroApp = "http://localhost:4322";

const roots: Root[] = [
  { dir: "packages/brand-svelte/src/lib", scope: "component" },
  { dir: "packages/brand-astro/src", scope: "component" },
  { dir: "packages/brand-core/src", scope: "component" },
  { dir: "boilerplates/svelte-app/src", scope: "demo" },
  { dir: "boilerplates/astro-app/src", scope: "demo" },
  { dir: "apps/site/src", scope: "demo" },
];
const excluded = ["apps/site/src/lib/type-usage.ts", "apps/site/src/pages/tokens/"];
const extensions = [".svelte", ".astro", ".ts", ".css"];
const kinds: TokenKind[] = ["size", "weight", "leading", "tracking", "family"];

const px = (rem: number) => +(rem * 16).toFixed(2);
const tailwindSizes: Record<string, [number, string]> = {
  xs: [0.75, "1rem"],
  sm: [0.875, "1.25rem"],
  base: [1, "1.5rem"],
  lg: [1.125, "1.75rem"],
  xl: [1.25, "1.75rem"],
  "2xl": [1.5, "2rem"],
  "3xl": [1.875, "2.25rem"],
  "4xl": [2.25, "2.5rem"],
  "5xl": [3, "1"],
  "6xl": [3.75, "1"],
  "7xl": [4.5, "1"],
  "8xl": [6, "1"],
  "9xl": [8, "1"],
};
const brandSizes = ["xs", "sm", "base", "lg", "xl"];
const tailwindWeights: Record<string, number> = {
  thin: 100,
  extralight: 200,
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
};
const brandWeights = ["light", "normal", "medium", "semibold"];
const tailwindTracking: Record<string, string> = {
  tighter: "-0.05em",
  tight: "-0.025em",
  normal: "0em",
  wide: "0.025em",
  wider: "0.05em",
  widest: "0.1em",
};
const tailwindLeading: Record<string, string> = {
  none: "1",
  tight: "1.25",
  snug: "1.375",
  normal: "1.5",
  relaxed: "1.625",
  loose: "2",
};
const tailwindFamilies: Record<string, string> = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, Cambria, serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
};

type Theme = {
  sizes: Map<string, { size: string; lineHeight?: string; tracking?: string }>;
  weights: Map<string, { dark?: string; light?: string }>;
  tracking: Map<string, string>;
  fonts: Map<string, string>;
};

function readTheme(): Theme {
  const css = readFileSync(join(root, "packages/brand-core/theme.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const theme: Theme = { sizes: new Map(), weights: new Map(), tracking: new Map(), fonts: new Map() };
  for (const [, name, prop, value] of css.matchAll(/--text-([a-z0-9]+)(--line-height|--letter-spacing)?:\s*([^;]+);/g)) {
    if (name === "color") continue;
    const entry = theme.sizes.get(name) ?? { size: "" };
    if (prop === "--line-height") entry.lineHeight = value.trim();
    else if (prop === "--letter-spacing") entry.tracking = value.trim();
    else entry.size = value.trim();
    theme.sizes.set(name, entry);
  }
  for (const [, name, value] of css.matchAll(/--tracking-([a-z0-9-]+):\s*([^;]+);/g)) theme.tracking.set(name, value.trim());
  for (const [, name, value] of css.matchAll(/--font-(sans|serif|mono|heading|[a-z]+):\s*([^;]+);/g))
    if (!name.startsWith("weight")) theme.fonts.set(name, value.trim());
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*--font-weight-[^{}]*)\}/g)) {
    const mode = /\.dark\b/.test(selector) ? "dark" : "light";
    for (const [, name, value] of body.matchAll(/--font-weight-([a-z]+):\s*([^;]+);/g)) {
      const entry = theme.weights.get(name) ?? {};
      entry[mode] = value.trim();
      theme.weights.set(name, entry);
    }
  }
  return theme;
}

function lengthPx(value: string): number | undefined {
  const match = value.trim().match(/^(-?[\d.]+)(rem|px|em)?$/);
  if (!match) return undefined;
  const n = Number(match[1]);
  return match[2] === "px" ? n : px(n);
}

function sizeValue(raw: string): string {
  const value = raw.replace(/_/g, " ").replace(/^length:/, "");
  const clamp = value.match(/^clamp\(([^,]+),([^,]+),([^)]+)\)$/);
  if (clamp) {
    const min = lengthPx(clamp[1]);
    const max = lengthPx(clamp[3]);
    return min !== undefined && max !== undefined ? min + "→" + max + "px " + value : value;
  }
  const single = value.match(/^([\d.]+)(rem|px)$/);
  if (single) {
    const n = Number(single[1]);
    return single[2] === "px" ? n + "px / " + +(n / 16).toFixed(4) + "rem" : px(n) + "px / " + n + "rem";
  }
  return value;
}

function classify(utility: string): [TokenKind, string][] {
  const u = utility.replace(/^!|!$/g, "");
  let m = u.match(/^text-([a-z0-9]+)(?:\/(.+))?$/);
  if (m && (m[1] in tailwindSizes || theme.sizes.has(m[1]))) {
    const out: [TokenKind, string][] = [["size", "text-" + m[1]]];
    if (m[2]) out.push(["leading", "leading-" + m[2]]);
    return out;
  }
  m = u.match(/^text-(\[|\()(.+)[\])](?:\/(.+))?$/);
  if (m && (m[2].startsWith("length:") || /^(-?[\d.]|clamp\(|calc\(|min\(|max\(|var\(--text-|var\(--font-size)/.test(m[2]))) {
    const out: [TokenKind, string][] = [["size", "text-" + m[1] + m[2] + (m[1] === "[" ? "]" : ")")]];
    if (m[3]) out.push(["leading", "leading-" + m[3]]);
    return out;
  }
  m = u.match(/^font-([a-z]+)$/);
  if (m && m[1] in tailwindWeights) return [["weight", u]];
  if (m && (m[1] in tailwindFamilies || theme.fonts.has(m[1]))) return [["family", u]];
  if (/^font-\[(\d+|weight:.+)\]$/.test(u)) return [["weight", u]];
  if (/^font-\[.+\]$/.test(u)) return [["family", u]];
  if (/^-?tracking-(\[.+\]|[a-z0-9-]+)$/.test(u)) return [["tracking", u]];
  if (/^leading-(\[.+\]|[a-z0-9.]+)$/.test(u)) return [["leading", u]];
  return [];
}

function stripVariants(cls: string): string {
  let depth = 0;
  let last = 0;
  for (let i = 0; i < cls.length; i++) {
    if (cls[i] === "[" || cls[i] === "(") depth++;
    else if (cls[i] === "]" || cls[i] === ")") depth--;
    else if (cls[i] === ":" && depth === 0) last = i + 1;
  }
  return cls.slice(last);
}

const bareUtilities = new Set(
  "flex grid block inline inline-block inline-flex inline-grid hidden truncate italic underline uppercase lowercase capitalize relative absolute fixed sticky static contents table group peer container prose shrink grow border rounded shadow outline ring transition antialiased isolate invisible visible ordinal transform filter blur resize grayscale invert sepia".split(" "),
);
const utilityShape = (token: string) =>
  bareUtilities.has(token) ||
  (/^[!-]?[a-z0-9@*[&(]/.test(token) && /[-:[]/.test(token) && !/[A-Z=]/.test(token.replace(/\[[^\]]*\]/g, "")));

function parseElement(text: string): Element | undefined {
  const classes = text.trim().split(/\s+/).filter(Boolean);
  if (!classes.length) return undefined;
  const tokens = new Map<TokenKind, string[]>();
  const typographic: string[] = [];
  for (const cls of classes) {
    const found = classify(stripVariants(cls));
    if (!found.length) continue;
    typographic.push(cls);
    for (const [kind, token] of found) {
      const list = tokens.get(kind) ?? [];
      const variant = cls !== stripVariants(cls);
      if (list.includes(token)) continue;
      if (variant) list.push(token);
      else list.unshift(token);
      tokens.set(kind, list);
    }
  }
  if (!typographic.length) return undefined;
  if (classes.filter(utilityShape).length / classes.length < 0.75) return undefined;
  return { line: 0, classes: typographic.join(" "), tokens };
}

function blank(text: string, pattern: RegExp): string {
  return text.replace(pattern, (match) => match.replace(/[^\n]/g, " "));
}

function stripComments(text: string): string {
  let out = blank(text, /<!--[\s\S]*?-->/g);
  out = blank(out, /\/\*[\s\S]*?\*\//g);
  return out.replace(/(^|[^:\w"'\x60\\])(\/\/[^\n]*)/gm, (_, lead: string, comment: string) => lead + " ".repeat(comment.length));
}

function lineAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

let recipes: Record<string, string> | undefined;
function recipeClasses(): Record<string, string> {
  if (recipes) return recipes;
  const source = readFileSync(join(root, "packages/brand-core/src/recipes.ts"), "utf8");
  const body = source.match(/export const type = \{([\s\S]*?)\}/)?.[1] ?? "";
  recipes = Object.fromEntries([...body.matchAll(/(\w+):\s*"([^"]*)"/g)].map((m) => [m[1], m[2]]));
  return recipes;
}

function extract(file: string, raw: string): Element[] {
  const text = stripComments(raw);
  const elements: Element[] = [];
  const push = (start: number, classes: string) => {
    const element = parseElement(classes);
    if (element) elements.push({ ...element, line: lineAt(text, start) });
  };
  if (file.endsWith(".css")) {
    for (const m of text.matchAll(/@apply\s+([^;}]+)/g)) push(m.index ?? 0, m[1]);
    return elements;
  }
  let start = 0;
  let opener = "";
  let depth = 0;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i];
    if (ch === "[" && depth === 0 && /[\w\-:!&@*]/.test(text[i - 1] ?? "")) depth = 1;
    else if (depth > 0 && ch === "[") depth++;
    else if (depth > 0 && ch === "]") depth--;
    else if (depth > 0 && ch === "\n") depth = 0;
    if (depth > 0) continue;
    if (i === text.length || ch === '"' || ch === "'" || ch === "\x60" || ch === "{" || ch === "}" || ch === "<" || ch === ";" || (ch === ">" && text[i - 1] !== "&") || ch === "$" || ch === "=" || ch === ",") {
      const textNode = opener === ">" && ch === "<";
      if (!textNode && i - start > 1 && i - start < 1200) push(start + (text.slice(start, i).search(/\S/) || 0), text.slice(start, i));
      start = i + 1;
      opener = ch ?? "";
    }
  }
  for (const m of text.matchAll(/\bclass:([\w\-[\]/.:]+)=/g)) push(m.index ?? 0, m[1]);
  if (/recipes/.test(text)) {
    const names = ["type", ...[...text.matchAll(/\btype as (\w+)/g)].map((m) => m[1])];
    const pattern = new RegExp("\\b(?:" + names.join("|") + ")\\.(\\w+)\\b", "g");
    const roles = recipeClasses();
    for (const m of text.matchAll(pattern)) if (roles[m[2]]) push(m.index ?? 0, roles[m[2]]);
  }
  return elements;
}

function walk(dir: string, files: string[]) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (extensions.some((ext) => name.endsWith(ext)) && !/\.(test|spec)\./.test(name)) files.push(path);
  }
}

function sanitize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[ ’–—―′¿'\x60~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function storyPreview(path: string): Preview {
  const source = readFileSync(path, "utf8");
  const title = source.match(/\btitle:\s*(['"\x60])(.+?)\1/)?.[2];
  const story = source.match(/<Story\b[^>]*?\bname=(['"])(.+?)\1/)?.[2];
  if (!title || !story) return undefined;
  return {
    label: "Storybook · " + title.split("/").pop(),
    href: storybook + "/?path=/story/" + sanitize(title) + "--" + sanitize(story),
  };
}

let previewData: { pieces: Piece[]; gallery: Map<string, string> } | undefined;
function previewSources() {
  if (previewData) return previewData;
  const pieces: Piece[] = JSON.parse(readFileSync(join(root, "packages/brand-roster/pieces.json"), "utf8")).pieces;
  const gallery = new Map<string, string>();
  const kitDir = join(root, "boilerplates/astro-app/src/pages/kit");
  for (const name of readdirSync(kitDir)) {
    if (!name.endsWith(".astro")) continue;
    for (const m of readFileSync(join(kitDir, name), "utf8").matchAll(/\bid=\{?['"]piece-([\w-]+)['"]/g))
      gallery.set(m[1], name.replace(/\.astro$/, ""));
  }
  previewData = { pieces, gallery };
  return previewData;
}

const known = (value: string | undefined) => Boolean(value && value !== "not yet");
const pieceStory = (piece: Piece): Preview =>
  known(piece.svelte) ? { label: "Storybook · " + piece.name, href: storybook + "/?path=/story/" + piece.svelte } : undefined;

function routeOf(path: string): string | undefined {
  const segments = path.split("/").filter((s) => !/^\(.+\)$/.test(s));
  if (segments.some((s) => s.includes("[") || s === "404" || s === "+error")) return undefined;
  return "/" + segments.join("/");
}

function previewFor(file: string): Preview {
  const { pieces, gallery } = previewSources();
  const svelteLib = "packages/brand-svelte/src/lib/";
  const astroKit = "packages/brand-astro/src/";
  if (file.startsWith(svelteLib)) {
    if (file.endsWith(".stories.svelte")) return storyPreview(join(root, file));
    const rel = file.slice(svelteLib.length);
    const piece = pieces.find((p) => p.svelteFile === rel && known(p.svelte));
    if (piece) return pieceStory(piece);
    const sibling = join(root, svelteLib, rel.replace(/\.(svelte|ts)$/, ".stories.svelte"));
    try {
      return storyPreview(sibling);
    } catch {
      const owner = rel.startsWith("ui/") && pieces.find((p) => known(p.svelte) && dirname(p.svelteFile) === dirname(rel));
      return owner ? pieceStory(owner) : undefined;
    }
  }
  if (file.startsWith(astroKit)) {
    const rel = file.slice(astroKit.length);
    const stem = basename(rel).replace(/\.\w+$/, "");
    const starwind = rel.match(/^starwind\/([^/]+)\//)?.[1];
    const piece =
      pieces.find((p) => p.astroFile === rel) ??
      (starwind
        ? pieces.find((p) => p.astroItem === "starwind-" + starwind)
        : pieces.find((p) => known(p.astro) && (p.astroItem === stem || p.astro === stem)));
    if (!piece) return undefined;
    if (dev && known(piece.astro))
      return {
        label: "Astro gallery · " + piece.name,
        href: astroApp + "/kit/" + (gallery.get(piece.astro) ?? piece.group) + "#piece-" + piece.astro,
      };
    return pieceStory(piece);
  }
  const sitePages = "apps/site/src/pages/";
  if (file.startsWith(sitePages) && file.endsWith(".astro")) {
    const route = routeOf(file.slice(sitePages.length).replace(/(^|\/)index\.astro$|\.astro$/, ""));
    if (!route) return undefined;
    const path = route === "/" ? "/" : route + "/";
    return { label: "Site · " + path, href: siteBase + path };
  }
  if (!dev) return undefined;
  const astroPages = "boilerplates/astro-app/src/pages/";
  if (file.startsWith(astroPages) && file.endsWith(".astro")) {
    const route = routeOf(file.slice(astroPages.length).replace(/(^|\/)index\.astro$|\.astro$/, ""));
    return route ? { label: "astro-app · " + route, href: astroApp + route } : undefined;
  }
  const svelteRoutes = "boilerplates/svelte-app/src/routes/";
  const routeFile = file.match(/\/\+(page|layout)\.svelte$/);
  if (file.startsWith(svelteRoutes) && routeFile) {
    const route = routeOf(dirname(file.slice(svelteRoutes.length)).replace(/^\.$/, ""));
    return route ? { label: "svelte-app · " + route, href: svelteApp + route } : undefined;
  }
  return undefined;
}

function tokenValue(kind: TokenKind, token: string): { value: string; defined: boolean; onScale: boolean } {
  const arbitrary = /\[.+\]|\(.+\)/.test(token);
  if (kind === "size") {
    const name = token.slice("text-".length);
    if (arbitrary) return { value: sizeValue(name.slice(1, -1)), defined: false, onScale: false };
    const themed = theme.sizes.get(name);
    if (themed) {
      const parts = [sizeValue(themed.size)];
      if (themed.lineHeight) parts.push("leading " + themed.lineHeight);
      if (themed.tracking) parts.push("tracking " + themed.tracking);
      return { value: parts.join(" · "), defined: true, onScale: true };
    }
    const [rem, lineHeight] = tailwindSizes[name];
    return {
      value: px(rem) + "px / " + rem + "rem · leading " + lineHeight,
      defined: true,
      onScale: brandSizes.includes(name),
    };
  }
  if (kind === "weight") {
    const name = token.slice("font-".length);
    if (arbitrary) return { value: name.slice(1, -1).replace(/^weight:/, ""), defined: false, onScale: false };
    const themed = theme.weights.get(name);
    const value = themed?.dark && themed.light ? themed.dark + " dark · " + themed.light + " light" : String(tailwindWeights[name]);
    return { value, defined: true, onScale: brandWeights.includes(name) };
  }
  if (kind === "tracking") {
    const negative = token.startsWith("-");
    const name = token.replace(/^-?tracking-/, "");
    const value = arbitrary ? name.slice(1, -1) : (theme.tracking.get(name) ?? tailwindTracking[name] ?? "unknown");
    return {
      value: negative ? "-(" + value + ")" : value,
      defined: !arbitrary && value !== "unknown",
      onScale: !arbitrary && theme.tracking.has(name),
    };
  }
  if (kind === "leading") {
    const name = token.slice("leading-".length);
    if (arbitrary) return { value: name.slice(1, -1), defined: false, onScale: false };
    if (name in tailwindLeading) return { value: tailwindLeading[name], defined: true, onScale: true };
    const n = Number(name);
    return Number.isFinite(n)
      ? { value: px(n * 0.25) + "px / " + n * 0.25 + "rem", defined: true, onScale: false }
      : { value: "unknown", defined: false, onScale: false };
  }
  const name = token.slice("font-".length);
  if (arbitrary) return { value: name.slice(1, -1).replace(/_/g, " "), defined: false, onScale: false };
  const themed = theme.fonts.get(name);
  return {
    value: themed ?? tailwindFamilies[name] ?? "unknown",
    defined: true,
    onScale: themed !== undefined,
  };
}

const theme = readTheme();
let memo: TypeUsage | undefined;

export function typeUsage(): TypeUsage {
  if (memo) return memo;
  const rows = new Map<string, TokenRow>();
  const combos = new Map<string, Combo>();
  const seen = new Set<string>();
  const filesWithUses = new Set<string>();
  let elements = 0;
  for (const { dir, scope: rootScope } of roots) {
    const files: string[] = [];
    walk(join(root, dir), files);
    for (const path of files.sort()) {
      const file = relative(root, path);
      if (seen.has(file) || excluded.some((x) => file === x || file.startsWith(x))) continue;
      seen.add(file);
      const scope: Scope = /\.stories\./.test(file) ? "demo" : rootScope;
      const found = extract(file, readFileSync(path, "utf8"));
      if (!found.length) continue;
      filesWithUses.add(file);
      const preview = previewFor(file);
      for (const element of found) {
        elements++;
        const use: Use = { file, line: element.line, scope, classes: element.classes, source: "vscode://file/" + path + ":" + element.line };
        if (preview) use.preview = preview;
        for (const [kind, tokens] of element.tokens) {
          for (const token of tokens) {
            const id = kind + " " + token;
            const row = rows.get(id) ?? { kind, token, ...tokenValue(kind, token), count: 0, componentCount: 0, demoCount: 0, uses: [] };
            row.count++;
            if (scope === "component") row.componentCount++;
            else row.demoCount++;
            row.uses.push(use);
            rows.set(id, row);
          }
        }
        const parts = {
          size: element.tokens.get("size")?.[0],
          weight: element.tokens.get("weight")?.[0],
          leading: element.tokens.get("leading")?.[0],
          tracking: element.tokens.get("tracking")?.[0],
        };
        const keyParts = [parts.size, parts.weight, parts.leading, parts.tracking].filter((p): p is string => Boolean(p));
        if (keyParts.length < 2) continue;
        const key = keyParts.join(" ");
        const combo: Combo = combos.get(key) ?? { key, count: 0, componentCount: 0, demoCount: 0, uses: [] };
        for (const name of ["size", "weight", "leading", "tracking"] as const) if (parts[name]) combo[name] = parts[name];
        combo.count++;
        if (scope === "component") combo.componentCount++;
        else combo.demoCount++;
        combo.uses.push(use);
        combos.set(key, combo);
      }
    }
  }
  memo = {
    generatedFrom: roots.map((r) => r.dir),
    rows: [...rows.values()].sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || b.count - a.count || a.token.localeCompare(b.token)),
    combos: [...combos.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key)),
    totals: { files: filesWithUses.size, elements },
  };
  return memo;
}
