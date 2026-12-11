import { existsSync, readdirSync, statSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { coreRoot } from "./paths.ts";
import type { AstroIntegrationLogger } from "astro";

function walk(dir: string, visit: (path: string, mtime: number) => void) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, visit);
    else visit(path, stat.mtimeMs);
  }
}

export function staleCore(): { file: string } | { missing: true } | null {
  if (coreRoot.split(sep).includes("node_modules")) return null;
  const src = join(coreRoot, "src");
  const dist = join(coreRoot, "dist");
  if (!existsSync(src)) return null;
  if (!existsSync(dist)) return { missing: true };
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
  const stale = staleCore();
  if (!stale) return;
  const what =
    "missing" in stale
      ? "@hmziqrs/brand-core has no dist/ build"
      : `@hmziqrs/brand-core/${stale.file} changed after core was built`;
  const fix = "Run `bun run --filter @hmziqrs/brand-core build` (or `bun install`, which builds it).";
  if (command === "build") throw new Error(`${what}. ${fix}`);
  logger.warn(`${what}, so the site runs the old build. ${fix}`);
}
