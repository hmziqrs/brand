import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, readFileSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  textureFiles,
  texturesDir,
  texturesFolder,
  texturesFor,
  texturesInText,
  missingTextures,
  TEXTURES_MISSING,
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

type TextureMode = "auto" | "all" | readonly string[];

type Scan = { used: Set<string>; missing: Set<string>; dynamic: string | undefined };

function scanOutput(out: string, folder: string): Scan {
  const target = join(out, folder);
  const targetPrefix = target.endsWith(sep) ? target : `${target}${sep}`;
  const scan: Scan = { used: new Set(), missing: new Set(), dynamic: undefined };
  walk(out, (file) => {
    if (file.startsWith(targetPrefix)) return;
    const ext = extname(file);
    const kind = MARKUP.has(ext) ? "markup" : SCRIPT.has(ext) ? "script" : null;
    if (!kind) return;
    const text = readFileSync(file, "utf8");
    if (kind === "markup") for (const name of missingTextures(text, folder)) scan.missing.add(name);
    const found = texturesInText(text, kind, folder);
    if (found === "all") scan.dynamic ??= file.slice(out.length);
    else for (const name of found) scan.used.add(name);
  });
  return scan;
}

function reportMissing(missing: ReadonlySet<string>, logger: AstroIntegrationLogger): void {
  if (!missing.size) return;
  const names = [...missing].toSorted().join(", ");
  if (!texturesDir) throw new Error(`${TEXTURES_MISSING}\nThe build uses ${names}.`);
  logger.warn(`textures: @hmziqrs/brand-textures has no ${names}`);
}

function pickTextures(
  out: string,
  folder: string,
  mode: TextureMode,
  onDemand: boolean,
  logger: AstroIntegrationLogger,
): { files: Set<string>; reason: string } {
  const all = () => new Set(textureFiles());
  if (onDemand && mode !== "auto" && !texturesDir) logger.warn(TEXTURES_MISSING);
  const scan = onDemand ? undefined : scanOutput(out, folder);
  if (scan) reportMissing(scan.missing, logger);
  if (mode === "all") return { files: all(), reason: 'textures: "all"' };
  const listed = Array.isArray(mode) ? texturesFor(mode) : undefined;
  if (listed?.unknown.length) logger.warn(`textures: no texture for ${listed.unknown.join(", ")}`);
  if (!scan) {
    if (listed) return { files: new Set(listed.files), reason: "explicit texture list" };
    return { files: all(), reason: "on-demand routes can name any texture" };
  }
  if (scan.dynamic) return { files: all(), reason: `${scan.dynamic} builds texture URLs at run time` };
  return { files: new Set([...(listed?.files ?? []), ...scan.used]), reason: "" };
}

export function copyTextures({
  dir,
  mode,
  path,
  onDemand,
  logger,
}: {
  dir: URL;
  mode: TextureMode;
  path?: string;
  onDemand: boolean;
  logger: AstroIntegrationLogger;
}): { copied: string[]; reason: string } {
  const out = fileURLToPath(dir);
  const folder = texturesFolder(path ?? TEXTURES_PATH);
  const target = join(out, folder);
  const { files, reason } = pickTextures(out, folder, mode, onDemand, logger);
  if (!files.size) return { copied: [], reason };
  mkdirSync(target, { recursive: true });
  for (const name of files) {
    const to = join(target, name);
    if (!existsSync(to)) copyFileSync(join(texturesDir, name), to);
  }
  return { copied: [...files].toSorted(), reason };
}
