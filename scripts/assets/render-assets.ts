import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";

import { color, inBand, readTheme, svgPaint, toHex } from "../../packages/brand-core/src/color.ts";
import { buildIco } from "../../packages/brand-core/src/icon-pack.ts";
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

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
};

const opentype = (await import("opentype.js")).default;
const { Resvg } = await import("@resvg/resvg-js");

function pngsToIco(pngs: Buffer[]): Promise<Buffer> {
  const entries = pngs.map((bytes) => ({
    size: bytes.length >= 24 && bytes.readUInt32BE(0) === 0x89504e47 ? bytes.readUInt32BE(16) : 32,
    bytes,
  }));
  return Promise.resolve(Buffer.from(buildIco(entries)));
}

type PathCommand = { type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number };

const fmtCompact = (n: number): string => {
  const s = Number(n.toFixed(2)).toString();
  if (s.startsWith("0.")) return s.slice(1);
  if (s.startsWith("-0.")) return `-${s.slice(2)}`;
  return s;
};

const joinCoords = (nums: readonly number[]): string => {
  let out = "";
  for (let i = 0; i < nums.length; i++) {
    const token = fmtCompact(nums[i] ?? 0);
    if (i > 0 && !token.startsWith("-") && !(token.startsWith(".") && out.includes("."))) {
      out += " ";
    }
    out += token;
  }
  return out;
};

const roundN = (n: number | undefined, d: number): number => Number((n ?? 0).toFixed(d));

function serializeCommands(commands: readonly PathCommand[], d: number): string {
  const out: string[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  for (const c of commands) {
    if (c.type === "M") {
      const x = roundN(c.x, d);
      const y = roundN(c.y, d);
      out.push(`M${joinCoords([x, y])}`);
      cx = sx = x;
      cy = sy = y;
      continue;
    }
    if (c.type === "L") {
      const x = roundN(c.x, d);
      const y = roundN(c.y, d);
      if (x === cx && y === cy) continue;
      if (x === cx) out.push(`V${fmtCompact(y)}`);
      else if (y === cy) out.push(`H${fmtCompact(x)}`);
      else out.push(`L${joinCoords([x, y])}`);
      cx = x;
      cy = y;
      continue;
    }
    if (c.type === "Q") {
      const x1 = roundN(c.x1, d);
      const y1 = roundN(c.y1, d);
      const x = roundN(c.x, d);
      const y = roundN(c.y, d);
      out.push(`Q${joinCoords([x1, y1, x, y])}`);
      cx = x;
      cy = y;
      continue;
    }
    if (c.type === "C") {
      const x1 = roundN(c.x1, d);
      const y1 = roundN(c.y1, d);
      const x2 = roundN(c.x2, d);
      const y2 = roundN(c.y2, d);
      const x = roundN(c.x, d);
      const y = roundN(c.y, d);
      out.push(`C${joinCoords([x1, y1, x2, y2, x, y])}`);
      cx = x;
      cy = y;
      continue;
    }
    if (c.type === "Z") {
      out.push("Z");
      cx = sx;
      cy = sy;
    }
  }
  return out.join("");
}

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
      pngToIco: pngsToIco,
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
const force = process.argv.includes("--force");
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

type StoredManifest = {
  digest: string;
  files: { path: string; sha256: string; bytes: number }[];
};

const sha256Hex = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

function targetIsFresh(target: (typeof targets)[number], digestSha: string): boolean {
  const mPath = manifestPath(target);
  if (!existsSync(mPath)) return false;
  try {
    const manifest = JSON.parse(readFileSync(mPath, "utf8")) as StoredManifest;
    if (manifest.digest !== digestSha) return false;
    const dir = exportsDir(target);
    for (const file of manifest.files) {
      const abs = join(dir, file.path);
      if (!existsSync(abs)) return false;
      const bytes = readFileSync(abs);
      if (bytes.length !== file.bytes || sha256Hex(bytes) !== file.sha256) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function compressSocialPngs(files: Record<string, Buffer | string>): Promise<Record<string, Buffer | string>> {
  const entries = await Promise.all(
    Object.entries(files).map(async ([name, content]) => {
      if (!name.endsWith(".png") || !Buffer.isBuffer(content)) return [name, content] as const;
      const optimized = await sharp(content).removeAlpha().png({ compressionLevel: 9, effort: 10 }).toBuffer();
      return [name, optimized] as const;
    }),
  );
  return Object.fromEntries(entries);
}

const emitDir = arg("emit");

for (const target of selected) {
  const digest = emitDir ? null : targetDigest(target);
  if (!emitDir && !force && digest && targetIsFresh(target, digest.sha256)) {
    console.log(`skipped ${target.id}: exports match manifest digest`);
    continue;
  }
  const primaryFont = target.settings.fonts[0];
  if (!primaryFont) throw new Error(`render-assets: ${target.id} has no fonts`);
  let files = await target.render({
    theme,
    color,
    inBand,
    svgPaint,
    toHex,
    Resvg: Resvg as unknown as RenderCtx["Resvg"],
    outlineFont: outlineFont(join(fontsDir, primaryFont)),
    outlineFonts: outlineFonts(target.settings.fonts),
    pngToIco: pngsToIco,
    fontFiles: target.settings.fonts.map((name) => join(fontsDir, name)),
  });
  if (target.id === "social") files = await compressSocialPngs(files);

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
    const targetFile = join(dir, name);
    mkdirSync(dirname(targetFile), { recursive: true });
    if (!existsSync(targetFile) || !readFileSync(targetFile).equals(bytes)) writeFileSync(targetFile, bytes);
    entries.push(fileEntry(dir, name, bytes));
  }

  const finalDigest = digest ?? targetDigest(target);
  writeFileSync(
    manifestPath(target),
    `${JSON.stringify(
      {
        target: target.id,
        command: `bun run render-assets --only ${target.id}`,
        digest: finalDigest.sha256,
        renderers: rendererVersions,
        settings: target.settings,
        inputs: finalDigest.inputs,
        files: entries,
      },
      null,
      2,
    )}\n`,
  );
  console.log(`rendered ${target.id}: ${entries.map((e) => `${e.path} (${e.bytes} bytes)`).join(", ")}`);
}

function syncCopy(copy: (typeof publicCopies)[number]): void {
  let written = 0;
  for (const file of copy.files) {
    const from = join(root, copy.from, file);
    if (!existsSync(from)) {
      console.error(`${copy.from} is missing ${file}; render it first — bun run render-assets --only logos`);
      process.exit(1);
    }
    const to = join(root, copy.to, file);
    const bytes = readFileSync(from);
    if (existsSync(to) && readFileSync(to).equals(bytes)) continue;
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, bytes);
    written += 1;
  }
  console.log(`synced ${copy.id}: ${written}/${copy.files.length} updated from ${copy.from} into ${copy.to}`);
}

if (!emitDir && (only === undefined || only === "logos")) for (const copy of publicCopies) syncCopy(copy);
