import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { color, inBand, readTheme, svgPaint, toHex } from "../../packages/brand-core/src/color.ts";
import { hmziqSites as family } from "../../packages/brand-core/src/presets/hmziq.ts";
import {
  publicCopies,
  exportFiles,
  exportsDir,
  fileEntry,
  manifestPath,
  rendererVersions,
  root,
  targetDigest,
  targets,
  type RenderCtx,
} from "./assets-lib.ts";
import { packFiles, type FullCtx } from "../../assets/logos/source/pack.ts";
import { settings as logosSettings } from "../../assets/logos/source/settings.ts";

type OutlinePath = {
  toPathData(decimalPlaces: number): string;
  getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
};
type OutlineFont = {
  getPath(
    text: string,
    x: number,
    y: number,
    size: number,
    options: { kerning: boolean; letterSpacing: number },
  ): OutlinePath;
};
type PngToIco = (pngs: Buffer[]) => Promise<Buffer>;

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
};

const opentype = (await import("opentype.js")).default;
const pngToIco = (await import("png-to-ico")).default as PngToIco;
const { Resvg } = await import("@resvg/resvg-js");
type PathCommand = { type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number };
const fmtNum = (n: number | undefined, decimals: number): string => Number((n ?? 0).toFixed(decimals)).toString();

function serializeCommand(c: PathCommand, d: number): string {
  if (c.type === "M" || c.type === "L") return `${c.type}${fmtNum(c.x, d)} ${fmtNum(c.y, d)}`;
  if (c.type === "Q") return `Q${fmtNum(c.x1, d)} ${fmtNum(c.y1, d)} ${fmtNum(c.x, d)} ${fmtNum(c.y, d)}`;
  if (c.type === "C")
    return `C${fmtNum(c.x1, d)} ${fmtNum(c.y1, d)} ${fmtNum(c.x2, d)} ${fmtNum(c.y2, d)} ${fmtNum(c.x, d)} ${fmtNum(c.y, d)}`;
  return c.type === "Z" ? "Z" : "";
}

const serializeCommands = (commands: readonly PathCommand[], decimals: number): string =>
  commands.map((c) => serializeCommand(c, decimals)).join("");

const outlineFont = (file: string): OutlineFont => {
  const bytes = readFileSync(file);
  const raw = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  return {
    getPath(text, x, y, size, options) {
      const path = raw.getPath(text, x, y, size, options);
      return {
        getBoundingBox: () => path.getBoundingBox(),
        // why: opentype.js 2.0 toPathData emits NaN on some coordinates, so serialize path.commands directly.
        toPathData: (decimals: number) => serializeCommands(path.commands, decimals),
      };
    },
  };
};
const outlineFonts = (names: string[]): Record<string, OutlineFont> =>
  Object.fromEntries(names.map((name) => [name, outlineFont(join(fontsDir, name))]));

const theme = readTheme(
  ["palette.css", "system.css"].map((file) => readFileSync(join(root, "packages/brand-core", file), "utf8")).join("\n"),
);
const fontsDir = join(root, "assets/fonts");
const texturesRoot = join(root, "packages/brand-textures/shader-textures");
const logosFontFiles: string[] = logosSettings.fonts.map((name) => join(fontsDir, name));

const packName = arg("name");
const packSymbol = arg("symbol");
const packIcon = arg("icon");
const packBg = arg("bg");
const packFg = arg("fg");
const packScale = arg("scale");
const packOut = arg("out");
const packMaterial = arg("material");
if (packName !== undefined || packSymbol !== undefined || packIcon !== undefined || packOut !== undefined) {
  if (!packName || (!packSymbol && !packIcon) || !packOut) {
    console.error(
      'render-assets: pass --name, --out, and either --symbol or --icon — bun run render-assets --name "Paperplane" --symbol Pp --out <folder>',
    );
    process.exit(1);
  }
  const inRoster = family.find(
    (f) => f.name.toLowerCase() === packName.toLowerCase() || f.id === packName.toLowerCase(),
  );
  if (inRoster?.id === "hmziq" && !packMaterial) {
    console.error(`${packName} is already rendered at assets/logos/exports/hmziq/`);
    process.exit(1);
  }
  if (packMaterial && !existsSync(join(texturesRoot, `${packMaterial}-480.webp`))) {
    console.error(`render-assets: no material named ${packMaterial} in packages/brand-textures/shader-textures`);
    process.exit(1);
  }
  const scale = packScale === undefined ? undefined : Number(packScale);
  if (scale !== undefined && (!Number.isFinite(scale) || scale <= 0 || scale > 1)) {
    console.error(`render-assets: --scale must be a number between 0 and 1, got ${packScale}`);
    process.exit(1);
  }
  const icon = packIcon ? { svg: readFileSync(packIcon, "utf8"), bg: packBg, fg: packFg, scale } : undefined;
  const primaryLogoFont = logosFontFiles[0];
  if (!primaryLogoFont) throw new Error("render-assets: logos settings has no fonts");
  const files = await packFiles(
    {
      theme,
      color,
      svgPaint,
      toHex,
      Resvg: Resvg as unknown as FullCtx["Resvg"],
      outlineFont: outlineFont(primaryLogoFont),
      pngToIco,
      fontFiles: logosFontFiles,
    },
    { name: packName, symbol: packSymbol, material: packMaterial ?? inRoster?.material, icon },
  );
  mkdirSync(packOut, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(packOut, name), Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8"));
  }
  console.log(`rendered the ${packName} pack into ${packOut}: ${Object.keys(files).length} files`);
  process.exit(0);
}

const only = arg("only");
const selected = only === undefined ? targets : targets.filter((t) => t.id === only);
if (!selected.length) {
  console.error(`No target named ${only}. Known targets: ${targets.map((t) => t.id).join(", ")}`);
  process.exit(1);
}

function pruneEmptyFolders(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(dir, entry.name);
    pruneEmptyFolders(path);
    if (readdirSync(path).length === 0) rmSync(path, { recursive: true });
  }
}

const emitDir = arg("emit");

for (const target of selected) {
  const primaryFont = target.settings.fonts[0];
  if (!primaryFont) throw new Error(`render-assets: ${target.id} has no fonts`);
  const files = await target.render({
    theme,
    color,
    inBand,
    svgPaint,
    toHex,
    Resvg: Resvg as unknown as RenderCtx["Resvg"],
    outlineFont: outlineFont(join(fontsDir, primaryFont)),
    outlineFonts: outlineFonts(target.settings.fonts),
    pngToIco,
    fontFiles: target.settings.fonts.map((name) => join(fontsDir, name)),
  });

  if (emitDir) {
    for (const [name, content] of Object.entries(files)) {
      const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
      mkdirSync(dirname(join(emitDir, name)), { recursive: true });
      writeFileSync(join(emitDir, name), bytes);
    }
    console.log(`emitted ${target.id} into ${emitDir} (${Object.keys(files).length} files)`);
    continue;
  }

  const dir = exportsDir(target);
  mkdirSync(dir, { recursive: true });
  for (const rel of exportFiles(dir)) {
    if (rel !== "manifest.json" && !(rel in files)) rmSync(join(dir, rel));
  }
  pruneEmptyFolders(dir);

  const entries: ReturnType<typeof fileEntry>[] = [];
  for (const [name, content] of Object.entries(files)) {
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), bytes);
    entries.push(fileEntry(dir, name, bytes));
  }

  const { inputs, sha256 } = targetDigest(target);
  writeFileSync(
    manifestPath(target),
    `${JSON.stringify(
      {
        target: target.id,
        command: `bun run render-assets --only ${target.id}`,
        digest: sha256,
        renderers: rendererVersions,
        settings: target.settings,
        inputs,
        files: entries,
      },
      null,
      2,
    )}\n`,
  );
  console.log(`rendered ${target.id}: ${entries.map((e) => `${e.path} (${e.bytes} bytes)`).join(", ")}`);
}

function syncCopy(copy: (typeof publicCopies)[number]): void {
  for (const file of copy.files) {
    const from = join(root, copy.from, file);
    if (!existsSync(from)) {
      console.error(`${copy.from} is missing ${file}; render it first — bun run render-assets --only logos`);
      process.exit(1);
    }
    mkdirSync(dirname(join(root, copy.to, file)), { recursive: true });
    writeFileSync(join(root, copy.to, file), readFileSync(from));
  }
  console.log(`synced ${copy.id}: ${copy.files.length} files from ${copy.from} into ${copy.to}`);
}

if (!emitDir && (only === undefined || only === "logos")) for (const copy of publicCopies) syncCopy(copy);
