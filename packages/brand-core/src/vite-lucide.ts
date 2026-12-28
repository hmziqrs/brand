import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";

export type LucidePackage = "@lucide/astro" | "@lucide/svelte";

type PackageSpec = {
  name: LucidePackage;
  dir: readonly string[];
  files: readonly (readonly string[])[];
};

const PACKAGES: Record<LucidePackage, PackageSpec> = {
  "@lucide/astro": {
    name: "@lucide/astro",
    dir: ["node_modules", "@lucide", "astro", "src"],
    files: [
      ["icons", "index.ts"],
      ["aliases", "aliases.ts"],
      ["aliases", "prefixed.ts"],
      ["aliases", "suffixed.ts"],
    ],
  },
  "@lucide/svelte": {
    name: "@lucide/svelte",
    dir: ["node_modules", "@lucide", "svelte", "dist"],
    files: [
      ["icons", "index.js"],
      ["aliases", "aliases.js"],
      ["aliases", "prefixed.js"],
      ["aliases", "suffixed.js"],
    ],
  },
};

const EXPORT_RE =
  /export\s*\{[^}]*\bdefault\s+as\s+([A-Za-z0-9_$]+)\s*\}\s*from\s*["'](?:\.\.?\/(?:icons\/)?)([a-z0-9-]+)(?:\.svelte)?["']/g;
const SPECIFIER_RE = /^([A-Za-z_$][A-Za-z0-9_$]*)(?:\s+as\s+([A-Za-z_$][A-Za-z0-9_$]*))?$/;
const IDENT_RE = /[A-Za-z0-9_$]/;
const REGEX_AFTER_PUNCT = new Set("(,=:[!&|?{};+-*%<>~^");
const REGEX_AFTER_KEYWORDS = new Set([
  "return",
  "throw",
  "case",
  "in",
  "of",
  "typeof",
  "void",
  "delete",
  "await",
  "yield",
  "new",
  "else",
  "do",
]);

const cache = new Map<string, Map<string, string>>();

function findPackageDir(spec: PackageSpec, roots: readonly string[]): string | null {
  for (const start of roots) {
    let dir = start;
    while (true) {
      const candidate = join(dir, ...spec.dir);
      const first = spec.files[0];
      if (first && existsSync(join(candidate, ...first))) return candidate;
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}

export function loadLucideIcons(pkg: LucidePackage, roots: string | readonly string[]): Map<string, string> {
  const spec = PACKAGES[pkg];
  const list = typeof roots === "string" ? [roots] : roots;
  const dir = findPackageDir(spec, list);
  if (!dir) return new Map();
  const key = `${pkg}:${dir}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const icons = new Map<string, string>();
  for (const parts of spec.files) {
    const file = join(dir, ...parts);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of text.matchAll(EXPORT_RE)) {
      const name = match[1];
      const slug = match[2];
      if (name && slug) icons.set(name, slug);
    }
  }
  cache.set(key, icons);
  return icons;
}

function skipWsAndComments(code: string, start: number): number {
  let i = start;
  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
      i++;
      continue;
    }
    if (ch === "/" && next === "/") {
      const end = code.indexOf("\n", i + 2);
      i = end === -1 ? code.length : end + 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      const end = code.indexOf("*/", i + 2);
      i = end === -1 ? code.length : end + 2;
      continue;
    }
    break;
  }
  return i;
}

function skipString(code: string, start: number): number {
  const quote = code[start];
  let i = start + 1;
  while (i < code.length) {
    if (code[i] === "\\") {
      i += 2;
      continue;
    }
    if (code[i] === quote) return i + 1;
    i++;
  }
  return code.length;
}

function skipRegex(code: string, start: number): number {
  let inClass = false;
  let i = start + 1;
  while (i < code.length) {
    const ch = code[i];
    if (ch === "\n") return start + 1;
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "[") inClass = true;
    else if (ch === "]") inClass = false;
    else if (ch === "/" && !inClass) {
      i++;
      while (i < code.length && /[a-z]/i.test(code[i] ?? "")) i++;
      return i;
    }
    i++;
  }
  return start + 1;
}

function canStartRegex(code: string, at: number): boolean {
  let i = at - 1;
  while (i >= 0 && (code[i] === " " || code[i] === "\t" || code[i] === "\r" || code[i] === "\n")) i--;
  if (i < 0) return true;
  const ch = code[i] ?? "";
  if (REGEX_AFTER_PUNCT.has(ch)) return true;
  if (!IDENT_RE.test(ch)) return false;
  let start = i;
  while (start > 0 && IDENT_RE.test(code[start - 1] ?? "")) start--;
  return REGEX_AFTER_KEYWORDS.has(code.slice(start, i + 1));
}

function skipTemplateExpression(code: string, start: number): number {
  let i = start;
  let depth = 1;
  while (i < code.length && depth > 0) {
    const c = code[i];
    if (c === "'" || c === '"') i = skipString(code, i);
    else if (c === "`") i = skipTemplate(code, i);
    else if (c === "/" && (code[i + 1] === "/" || code[i + 1] === "*")) i = skipWsAndComments(code, i);
    else if (c === "/" && canStartRegex(code, i)) i = skipRegex(code, i);
    else {
      depth += c === "{" ? 1 : c === "}" ? -1 : 0;
      i++;
    }
  }
  return i;
}

function skipTemplate(code: string, start: number): number {
  let i = start + 1;
  while (i < code.length) {
    const ch = code[i];
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "`") return i + 1;
    if (ch === "$" && code[i + 1] === "{") {
      i = skipTemplateExpression(code, i + 2);
      continue;
    }
    i++;
  }
  return code.length;
}

function readBraceBlock(code: string, start: number): { body: string; end: number } | null {
  if (code[start] !== "{") return null;
  let i = start + 1;
  let body = "";
  while (i < code.length) {
    const ch = code[i];
    if (ch === "}") return { body, end: i + 1 };
    if (ch === "/" && (code[i + 1] === "/" || code[i + 1] === "*")) {
      i = skipWsAndComments(code, i);
      body += " ";
      continue;
    }
    body += ch;
    i++;
  }
  return null;
}

function readSpecifier(code: string, start: number): { value: string; end: number } | null {
  const quote = code[start];
  if (quote !== '"' && quote !== "'") return null;
  const end = skipString(code, start);
  if (end <= start + 1 || code[end - 1] !== quote) return null;
  return { value: code.slice(start + 1, end - 1), end };
}

function matchBarrel(specifier: string, pkg: LucidePackage): boolean {
  return specifier === pkg || specifier === `${pkg}/icons`;
}

type ReplacementInput = {
  kind: "import" | "export";
  body: string;
  pkg: LucidePackage;
  specifier: string;
  icons: ReadonlyMap<string, string>;
  indent: string;
};

function formatReplacement({ kind, body, pkg, specifier, icons, indent }: ReplacementInput): string | null {
  const rewritten: string[] = [];
  const kept: string[] = [];
  for (const raw of body.split(",")) {
    const item = raw.trim();
    if (!item) continue;
    const parsed = SPECIFIER_RE.exec(item);
    const imported = parsed?.[1];
    const local = parsed?.[2] ?? imported;
    const slug = imported ? icons.get(imported) : undefined;
    if (slug && local) {
      if (kind === "import") rewritten.push(`${indent}import ${local} from "${pkg}/icons/${slug}";`);
      else rewritten.push(`${indent}export { default as ${local} } from "${pkg}/icons/${slug}";`);
    } else {
      kept.push(item);
    }
  }
  if (!rewritten.length) return null;
  if (kept.length) rewritten.push(`${indent}${kind} { ${kept.join(", ")} } from "${specifier}";`);
  return rewritten.join("\n");
}

function readStatementKind(code: string, at: number): "import" | "export" | null {
  const kind = code.startsWith("import", at) ? "import" : code.startsWith("export", at) ? "export" : null;
  if (!kind) return null;
  const prev = code[at - 1];
  const next = code[at + kind.length];
  if (prev && (IDENT_RE.test(prev) || prev === ".")) return null;
  if (next && IDENT_RE.test(next)) return null;
  return kind;
}

function readFromEnd(code: string, start: number, pkg: LucidePackage): { specifier: string; end: number } | null {
  const fromAt = skipWsAndComments(code, start);
  if (!code.startsWith("from", fromAt)) return null;
  const afterFrom = fromAt + 4;
  if (code[afterFrom] && IDENT_RE.test(code[afterFrom])) return null;
  const spec = readSpecifier(code, skipWsAndComments(code, afterFrom));
  if (!spec || !matchBarrel(spec.value, pkg)) return null;
  const semiAt = skipWsAndComments(code, spec.end);
  return { specifier: spec.value, end: code[semiAt] === ";" ? semiAt + 1 : spec.end };
}

function tryMatchStatement(
  code: string,
  at: number,
  pkg: LucidePackage,
  icons: ReadonlyMap<string, string>,
): { replacement: string; end: number } | null {
  const kind = readStatementKind(code, at);
  if (!kind) return null;
  const block = readBraceBlock(code, skipWsAndComments(code, at + kind.length));
  if (!block) return null;
  const from = readFromEnd(code, block.end, pkg);
  if (from === null) return null;

  const lineStart = code.lastIndexOf("\n", at - 1) + 1;
  const prefix = code.slice(lineStart, at);
  const indent = /^[ \t]*$/.test(prefix) ? prefix : "";
  const replacement = formatReplacement({ kind, body: block.body, pkg, specifier: from.specifier, icons, indent });
  if (!replacement) return null;
  return { replacement: indent ? replacement.slice(indent.length) : replacement, end: from.end };
}

function skipNonCode(code: string, i: number): number {
  const ch = code[i];
  if (ch === "'" || ch === '"') return skipString(code, i);
  if (ch === "`") return skipTemplate(code, i);
  if (ch === "/" && (code[i + 1] === "/" || code[i + 1] === "*")) return skipWsAndComments(code, i);
  if (ch === "/" && canStartRegex(code, i)) return skipRegex(code, i);
  return i;
}

export function rewriteLucideImports(
  code: string,
  icons: ReadonlyMap<string, string>,
  pkg: LucidePackage = "@lucide/astro",
): string {
  if (!icons.size || !code.includes(pkg)) return code;
  let out = "";
  let last = 0;
  let i = 0;
  while (i < code.length) {
    const skipped = skipNonCode(code, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    const ch = code[i];
    if (ch === "i" || ch === "e") {
      const matched = tryMatchStatement(code, i, pkg, icons);
      if (matched) {
        out += code.slice(last, i) + matched.replacement;
        last = matched.end;
        i = matched.end;
        continue;
      }
    }
    i++;
  }
  return last === 0 ? code : out + code.slice(last);
}

const NON_CODE_EXT = new Set([
  ".css",
  ".scss",
  ".sass",
  ".less",
  ".json",
  ".svg",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".ico",
  ".avif",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".eot",
  ".wasm",
  ".map",
]);

export function brandLucide({
  root = process.cwd(),
  extraRoots = [],
  packages = ["@lucide/astro", "@lucide/svelte"],
}: {
  root?: string;
  extraRoots?: readonly string[];
  packages?: readonly LucidePackage[];
} = {}): { name: string; transform(code: string, id: string): { code: string; map: null } | null } {
  const roots = [root, ...extraRoots];
  const loaded = new Map<LucidePackage, Map<string, string>>();
  return {
    name: "hmziq:brand-lucide",
    transform(code, id) {
      if (NON_CODE_EXT.has(extname(id.replace(/[?#].*$/, ""))) || !code.includes("@lucide/")) return null;
      let next = code;
      for (const pkg of packages) {
        if (id.includes(`/${pkg}/`) || id.includes(`\\${pkg.replace("/", "\\")}\\`)) continue;
        if (!next.includes(pkg)) continue;
        let icons = loaded.get(pkg);
        if (!icons) {
          icons = loadLucideIcons(pkg, roots);
          loaded.set(pkg, icons);
        }
        next = rewriteLucideImports(next, icons, pkg);
      }
      return next === code ? null : { code: next, map: null };
    },
  };
}
