import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, readFileSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  textureFiles,
  texturesDir,
  texturesFolder,
  texturesFor,
  texturesInText,
  TEXTURES_PATH,
} from "@hmziqrs/brand-core/vite";
import type { AstroIntegrationLogger } from "astro";

const MARKUP = new Set([".html", ".css", ".svg", ".xml", ".json", ".webmanifest", ".txt"]);
const SCRIPT = new Set([".js", ".mjs"]);

function walk(dir: string, visit: (file: string) => void) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, visit);
    else visit(path);
  }
}

export function copyTextures({
  dir,
  mode,
  path,
  onDemand,
  logger,
}: {
  dir: URL;
  mode: "auto" | "all" | readonly string[];
  path?: string;
  onDemand: boolean;
  logger: AstroIntegrationLogger;
}): { copied: string[]; reason: string } {
  const out = fileURLToPath(dir);
  const folder = texturesFolder(path ?? TEXTURES_PATH);
  const target = join(out, folder);
  const targetPrefix = target.endsWith(sep) ? target : `${target}${sep}`;
  let files: Set<string> = new Set();
  let reason = "";

  if (mode === "all") {
    files = new Set(textureFiles());
    reason = 'textures: "all"';
  } else if (Array.isArray(mode)) {
    const picked = texturesFor(mode);
    if (picked.unknown.length) logger.warn(`textures: no texture for ${picked.unknown.join(", ")}`);
    for (const name of picked.files) files.add(name);
    if (onDemand) {
      reason = "explicit texture list";
    } else {
      const dynamic: string[] = [];
      walk(out, (file) => {
        if (file.startsWith(targetPrefix)) return;
        const ext = extname(file);
        const kind = MARKUP.has(ext) ? "markup" : SCRIPT.has(ext) ? "script" : null;
        if (!kind) return;
        const found = texturesInText(readFileSync(file, "utf8"), kind, folder);
        if (found === "all") dynamic.push(file.slice(out.length));
        else for (const name of found) files.add(name);
      });
      if (dynamic.length) {
        files = new Set(textureFiles());
        reason = `${dynamic[0]} builds texture URLs at run time`;
      }
    }
  } else if (onDemand) {
    files = new Set(textureFiles());
    reason = "on-demand routes can name any texture";
  } else {
    const dynamic: string[] = [];
    walk(out, (file) => {
      if (file.startsWith(targetPrefix)) return;
      const ext = extname(file);
      const kind = MARKUP.has(ext) ? "markup" : SCRIPT.has(ext) ? "script" : null;
      if (!kind) return;
      const found = texturesInText(readFileSync(file, "utf8"), kind, folder);
      if (found === "all") dynamic.push(file.slice(out.length));
      else for (const name of found) files.add(name);
    });
    if (dynamic.length) {
      files = new Set(textureFiles());
      reason = `${dynamic[0]} builds texture URLs at run time`;
    }
  }

  if (!files.size) return { copied: [], reason };
  mkdirSync(target, { recursive: true });
  for (const name of files) {
    const to = join(target, name);
    if (!existsSync(to)) copyFileSync(join(texturesDir, name), to);
  }
  return { copied: [...files].toSorted(), reason };
}
