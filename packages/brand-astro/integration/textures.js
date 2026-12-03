// Shader poster textures after a build: copy only the ones the output names.
// "auto": scan the built HTML, CSS and JS. JavaScript that builds texture URLs at
// run time (it names the folder but no file) or any on-demand route means every
// texture is copied, since no scan can know what those will ask for.
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MARKUP = new Set([".html", ".css", ".svg", ".xml", ".json", ".webmanifest", ".txt"]);
const SCRIPT = new Set([".js", ".mjs"]);

/** @param {string} dir @param {(file: string) => void} visit */
function walk(dir, visit) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, visit);
    else visit(path);
  }
}

/**
 * @param {{
 *   dir: URL;
 *   mode: "auto" | "all" | readonly string[];
 *   path?: string;
 *   onDemand: boolean;
 *   logger: import("astro").AstroIntegrationLogger;
 * }} input
 * @returns {Promise<{ copied: string[]; reason: string }>}
 */
export async function copyTextures({ dir, mode, path, onDemand, logger }) {
  const vite = await import("@hmziq/brand-core/vite");
  const out = fileURLToPath(dir);
  const folder = vite.texturesFolder(path ?? vite.TEXTURES_PATH);
  const target = join(out, folder);
  /** @type {Set<string>} */
  let files = new Set();
  let reason = "";

  if (mode === "all") {
    files = new Set(vite.textureFiles());
    reason = 'textures: "all"';
  } else if (onDemand) {
    files = new Set(vite.textureFiles());
    reason = "on-demand routes can name any texture";
  } else {
    /** @type {string[]} */
    const dynamic = [];
    walk(out, (file) => {
      if (file.startsWith(target)) return;
      const ext = extname(file);
      const kind = MARKUP.has(ext) ? "markup" : SCRIPT.has(ext) ? "script" : null;
      if (!kind) return;
      const found = vite.texturesInText(readFileSync(file, "utf8"), kind, folder);
      if (found === "all") dynamic.push(file.slice(out.length));
      else for (const name of found) files.add(name);
    });
    if (dynamic.length) {
      files = new Set(vite.textureFiles());
      reason = `${dynamic[0]} builds texture URLs at run time`;
    }
    if (Array.isArray(mode)) {
      const picked = vite.texturesFor(mode);
      if (picked.unknown.length) logger.warn(`textures: no texture for ${picked.unknown.join(", ")}`);
      for (const name of picked.files) files.add(name);
    }
  }

  if (!files.size) return { copied: [], reason };
  mkdirSync(target, { recursive: true });
  for (const name of files) {
    const to = join(target, name);
    if (!existsSync(to)) copyFileSync(join(vite.texturesDir, name), to);
  }
  return { copied: [...files].toSorted(), reason };
}
