import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { kitRoot } from "./paths.ts";
import type { VitePlugin } from "./types.ts";

const EXPORT_RE = /export\s*\{[^}]*\bdefault\s+as\s+([A-Za-z0-9_$]+)\s*\}\s*from\s*["'](?:\.\.?\/(?:icons\/)?)([a-z0-9-]+)["']/g;
const IMPORT_RE = /(?:^|(?<=[\n;]))([ \t]*)import\s*\{([^}]+)\}\s*from\s*["']@lucide\/astro(?:\/icons)?["']\s*;?/g;
const SPECIFIER_RE = /^([A-Za-z_$][A-Za-z0-9_$]*)(?:\s+as\s+([A-Za-z_$][A-Za-z0-9_$]*))?$/;
const INDEX_FILES = [["icons", "index.ts"], ["aliases", "aliases.ts"], ["aliases", "prefixed.ts"], ["aliases", "suffixed.ts"]] as const;

const cache = new Map<string, Map<string, string>>();

function findLucideSrc(root: string): string | null {
  for (const start of [root, kitRoot]) {
    let dir = start;
    while (true) {
      const candidate = join(dir, "node_modules", "@lucide", "astro", "src");
      if (existsSync(join(candidate, "icons", "index.ts"))) return candidate;
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}

export function loadLucideIcons(root: string): Map<string, string> {
  const srcDir = findLucideSrc(root);
  if (!srcDir) return new Map();
  const cached = cache.get(srcDir);
  if (cached) return cached;

  const icons = new Map<string, string>();
  for (const parts of INDEX_FILES) {
    const file = join(srcDir, ...parts);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of text.matchAll(EXPORT_RE)) {
      const name = match[1];
      const slug = match[2];
      if (name && slug) icons.set(name, slug);
    }
  }
  cache.set(srcDir, icons);
  return icons;
}

export function rewriteLucideImports(code: string, icons: ReadonlyMap<string, string>): string {
  if (!icons.size || !code.includes("@lucide/astro")) return code;
  return code.replace(IMPORT_RE, (full, indent: string, specifiers: string) => {
    const rewritten: string[] = [];
    const kept: string[] = [];
    for (const raw of specifiers.split(",")) {
      const item = raw.trim();
      if (!item) continue;
      const parsed = SPECIFIER_RE.exec(item);
      const imported = parsed?.[1];
      const local = parsed?.[2] ?? imported;
      const slug = imported ? icons.get(imported) : undefined;
      if (slug && local) rewritten.push(`${indent}import ${local} from "@lucide/astro/icons/${slug}";`);
      else kept.push(item);
    }
    if (!rewritten.length) return full;
    if (kept.length) rewritten.push(`${indent}import { ${kept.join(", ")} } from "@lucide/astro";`);
    return rewritten.join("\n");
  });
}

export function lucidePlugin({ root }: { root: string }): VitePlugin {
  let icons: Map<string, string> | null = null;
  return {
    name: "hmziq:brand:lucide",
    transform(code, id) {
      if (id.includes("/@lucide/astro/") || id.includes("\\@lucide/astro\\")) return null;
      if (!code.includes("@lucide/astro")) return null;
      icons ??= loadLucideIcons(root);
      const next = rewriteLucideImports(code, icons);
      return next === code ? null : { code: next, map: null };
    },
  };
}
