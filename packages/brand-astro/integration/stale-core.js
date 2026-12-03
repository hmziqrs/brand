// Core ships compiled (dist/). In a workspace or submodule, editing core's src
// without rebuilding means the site runs old code. Only checked when core is not
// an installed package (installed tarballs carry no meaningful file times).
import { existsSync, readdirSync, statSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { coreRoot } from "./paths.js";

/** @param {string} dir @param {(path: string, mtime: number) => void} visit */
function walk(dir, visit) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, visit);
    else visit(path, stat.mtimeMs);
  }
}

/**
 * The newest core source file that is newer than the oldest built entry, or null when dist is current.
 * @returns {{ file: string } | { missing: true } | null}
 */
export function staleCore() {
  if (coreRoot.split(sep).includes("node_modules")) return null;
  const src = join(coreRoot, "src");
  const dist = join(coreRoot, "dist");
  if (!existsSync(src)) return null;
  if (!existsSync(dist)) return { missing: true };
  let built = Infinity;
  walk(dist, (path, mtime) => {
    if (extname(path) === ".js") built = Math.min(built, mtime);
  });
  /** @type {{ file: string; mtime: number } | null} */
  let newest = null;
  walk(src, (path, mtime) => {
    if (extname(path) === ".ts" && mtime > built && (!newest || mtime > newest.mtime)) newest = { file: path, mtime };
  });
  return newest ? { file: /** @type {{ file: string }} */ (newest).file.slice(coreRoot.length + 1) } : null;
}

/**
 * Warns in dev, throws in a build.
 * @param {{ command: string; logger: import("astro").AstroIntegrationLogger }} input
 */
export function guardStaleCore({ command, logger }) {
  const stale = staleCore();
  if (!stale) return;
  const what = "missing" in stale ? "@hmziq/brand-core has no dist/ build" : `@hmziq/brand-core/${stale.file} changed after core was built`;
  const fix = "Run `bun run --filter @hmziq/brand-core build` (or `bun install`, which builds it).";
  if (command === "build") throw new Error(`${what}. ${fix}`);
  logger.warn(`${what}, so the site runs the old build. ${fix}`);
}
