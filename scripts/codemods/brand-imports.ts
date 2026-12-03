// Rewrites every `$brand/<path>` import specifier to an explicit file path under the kit's source:
//   "$brand/utils"              -> "#brand/utils.ts"
//   "$brand/starwind/button"    -> "#brand/starwind/button/index.ts"
//   "$brand/styles/kit.css"     -> "#brand/styles/kit.css"
// Covers `import`, `import type`, `export ... from`, dynamic `import("...")`, side-effect `import "..."` and CSS `@import`,
// because it rewrites every quoted `$brand/...` literal. Relative imports are left alone.
//
//   bun scripts/codemods/brand-imports.ts [--root <dir>] [--src <kit src>] [--to "#brand" | "@hmziq/brand-astro"] [--dry]
//
// --root  folder to rewrite (default packages/brand-astro/src)
// --src   the kit source `$brand` points at (default packages/brand-astro/src)
// --to    prefix to write (default "#brand")
// --dry   print what would change, write nothing

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { blankTemplateLiterals, rel, resolveImport, stripBlockComments, walkFiles } from "../registry-lib.ts";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i > -1 ? args[i + 1] : undefined;
};

const root = resolve(flag("root") ?? resolve(repo, "packages/brand-astro/src"));
const src = resolve(flag("src") ?? resolve(repo, "packages/brand-astro/src"));
const to = (flag("to") ?? "#brand").replace(/\/+$/, "");
const dry = args.includes("--dry");

if (to !== "#brand" && to !== "@hmziq/brand-astro") {
  console.error(`--to must be "#brand" or "@hmziq/brand-astro", got "${to}"`);
  process.exit(1);
}

const EXTENSIONS = [".astro", ".ts", ".tsx", ".js", ".mjs", ".mts", ".css", ".md", ".mdx", ".svelte"];
const literal = /(["'`])\$brand\/([^"'`\s]+)\1/g;
// Same scanner as registry-lib's buildGraph, used to count real import specifiers.
const importPattern =
  /(?:import|export)[^'"`]*from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|@import\s+["']([^"']+)["']|@plugin\s+["']([^"']+)["']|(?<![@\w])import\s+["']([^"']+)["']/g;

let filesChanged = 0;
let rewritten = 0;
const unresolved: string[] = [];
const notImports: string[] = [];
const leftovers: string[] = [];

const lineOf = (source: string, index: number): number => source.slice(0, index).split("\n").length;

for (const file of walkFiles(root)) {
  if (!EXTENSIONS.some((e) => file.endsWith(e))) continue;
  if (file.includes("/node_modules/") || file.includes("/dist/") || file.includes("/.astro/")) continue;
  const source = readFileSync(file, "utf8");
  if (!source.includes("$brand")) continue;

  const imported = new Set<string>();
  for (const m of blankTemplateLiterals(stripBlockComments(source)).matchAll(importPattern)) {
    const spec = m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5];
    if (spec?.startsWith("$brand/")) imported.add(spec);
  }

  let count = 0;
  const next = source.replace(literal, (whole, quote: string, path: string, at: number) => {
    const spec = `$brand/${path}`;
    const target = resolveImport(spec, file, src);
    if (!target) {
      unresolved.push(`${rel(repo, file)}:${lineOf(source, at)}  ${spec}`);
      return whole;
    }
    if (!imported.has(spec)) notImports.push(`${rel(repo, file)}:${lineOf(source, at)}  ${spec}`);
    count += 1;
    return `${quote}${to}/${rel(src, target)}${quote}`;
  });

  for (const m of next.matchAll(/\$brand\b/g)) leftovers.push(`${rel(repo, file)}:${lineOf(next, m.index ?? 0)}`);
  if (count === 0) continue;
  filesChanged += 1;
  rewritten += count;
  if (dry) console.log(`would rewrite ${count} in ${rel(repo, file)}`);
  else writeFileSync(file, next);
}

console.log(`${dry ? "Would rewrite" : "Rewrote"} ${rewritten} specifiers in ${filesChanged} files under ${rel(repo, root) || "."} (to ${to}/).`);
if (notImports.length) {
  console.log(`Rewritten outside an import statement (strings, code samples), check by hand:`);
  for (const line of notImports) console.log(`  ${line}`);
}
if (leftovers.length) {
  console.log(`"$brand" still mentioned (comments or prose), update by hand if it names a path:`);
  for (const line of leftovers) console.log(`  ${line}`);
}
if (unresolved.length) {
  console.error(`Not resolved under ${rel(repo, src)}, left as is:`);
  for (const line of unresolved) console.error(`  ${line}`);
  process.exitCode = 1;
}
