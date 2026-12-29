import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { ingotScrim, logoDefaults } from "../../../packages/brand-core/src/logo.ts";

const texturesDir = fileURLToPath(new URL("../../../packages/brand-textures/shader-textures/", import.meta.url));

export type IngotTexture = {
  id: string;
  dataUri: string;
  toneHex: string;
  scrim: { center: number; edge: number };
};

const textureCache = new Map<string, Promise<IngotTexture>>();

export function loadIngotTexture(material: string): Promise<IngotTexture> {
  const cached = textureCache.get(material);
  if (cached) return cached;
  const pending = (async () => {
    const file = `${texturesDir}${material}-480.webp`;
    const base = sharp(file);
    const [jpeg, stats] = await Promise.all([
      base
        .clone()
        .extract({ left: 0, top: 0, width: 264, height: 264 })
        .jpeg({ quality: 88, mozjpeg: true })
        .toBuffer(),
      base.clone().stats(),
    ]);
    const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
    const r = stats.channels[0]?.mean ?? 0;
    const g = stats.channels[1]?.mean ?? 0;
    const b = stats.channels[2]?.mean ?? 0;
    return {
      id: material,
      dataUri: `data:image/jpeg;base64,${jpeg.toString("base64")}`,
      toneHex: `#${hex(r)}${hex(g)}${hex(b)}`,
      scrim: ingotScrim(material),
    };
  })().catch((error: unknown) => {
    textureCache.delete(material);
    throw error;
  });
  textureCache.set(material, pending);
  return pending;
}

type Color = { rgb: [number, number, number]; alpha: number };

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
    opts: { kerning: boolean; letterSpacing: number },
  ): OutlinePath;
};

export type Ctx = {
  Resvg: new (svg: string, options: unknown) => ResvgLike;
  outlineFont: OutlineFont;
  color: (tokens: Record<string, string>, name: string) => Color;
  svgPaint: (c: Color, as?: "fill" | "stroke") => string;
};
type ResvgLike = { render(): { asPng(): Buffer; pixels?: Uint8Array; width?: number; height?: number } };

export type Measured = { left: number; width: number; top: number; bottom: number };

const round = (x: number) => Number(x.toFixed(2));
const outlineRuns = new WeakMap<OutlineFont, Map<string, { d: string; ink: Measured }>>();

export function outlinedRun(ctx: Ctx, text: string, size: number): { d: string; ink: Measured } {
  let byKey = outlineRuns.get(ctx.outlineFont);
  if (!byKey) {
    byKey = new Map();
    outlineRuns.set(ctx.outlineFont, byKey);
  }
  const key = `${text}\0${size}`;
  const hit = byKey.get(key);
  if (hit) return hit;
  const look = logoDefaults;
  const path = ctx.outlineFont.getPath(text, 0, 0, size, { kerning: true, letterSpacing: look.tracking });
  const bb = path.getBoundingBox();
  const out = { d: path.toPathData(2), ink: { left: bb.x1, width: bb.x2 - bb.x1, top: bb.y1, bottom: bb.y2 } };
  byKey.set(key, out);
  return out;
}

export function lookPaint(ctx: Ctx, page: Record<string, string>, name: string): string {
  const token = name === "current" ? "foreground" : name;
  return ctx.svgPaint(ctx.color(page, token));
}

export function symbolAndSquare(
  ctx: Ctx,
  page: Record<string, string>,
  symbol: string,
  fontSize: number,
  symbolFill?: string,
): { svg: (x: number, y: number) => string; ink: { width: number; top: number; bottom: number } } {
  const look = logoDefaults;
  const square = look.markSize * fontSize;
  const gap = look.gap * fontSize;
  const run = outlinedRun(ctx, symbol, fontSize);
  const ink = {
    width: run.ink.width + gap + square,
    top: Math.min(run.ink.top, -square),
    bottom: Math.max(run.ink.bottom, 0),
  };
  const paint = symbolFill ? `fill="${symbolFill}"` : lookPaint(ctx, page, look.symbol);
  const svg = (x: number, y: number) =>
    [
      `<path transform="translate(${round(x - run.ink.left)} ${round(y)})" d="${run.d}" ${paint}/>`,
      `<rect x="${round(x + run.ink.width + gap)}" y="${round(y - square)}" width="${round(square)}" height="${round(square)}" ${lookPaint(ctx, page, look.markSquare)}/>`,
    ].join("\n");
  return { svg, ink };
}

export function ingotBackdrop(size: number, rx: number, texture: IngotTexture, fullBleed = false): string {
  const uid = `ingot-${texture.id}-${Math.round(size)}${fullBleed ? "-fb" : ""}`;
  const lw = Math.max(1, size * 0.018);
  const clipRect = fullBleed
    ? `<rect x="0" y="0" width="${round(size)}" height="${round(size)}"/>`
    : `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" rx="${round(rx)}"/>`;
  const base =
    size <= 24
      ? `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" fill="${texture.toneHex}"/>`
      : `<image href="${texture.dataUri}" x="0" y="0" width="${round(size)}" height="${round(size)}" preserveAspectRatio="xMidYMid slice"/>`;
  const defs = [
    `<clipPath id="${uid}-clip">${clipRect}</clipPath>`,
    `<radialGradient id="${uid}-scrim" cx="50%" cy="50%" r="72%">`,
    `<stop offset="8%" stop-color="#000000" stop-opacity="${texture.scrim.center}"/>`,
    `<stop offset="100%" stop-color="#000000" stop-opacity="${texture.scrim.edge}"/>`,
    `</radialGradient>`,
    ...(!fullBleed
      ? [
          `<linearGradient id="${uid}-rim" x1="0%" y1="0%" x2="100%" y2="100%">`,
          `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>`,
          `<stop offset="50%" stop-color="#ffffff" stop-opacity="0.08"/>`,
          `<stop offset="100%" stop-color="#000000" stop-opacity="0.42"/>`,
          `</linearGradient>`,
        ]
      : []),
  ].join("\n");
  const rim = fullBleed
    ? ""
    : `\n<rect x="${round(lw / 2)}" y="${round(lw / 2)}" width="${round(size - lw)}" height="${round(size - lw)}" rx="${round(Math.max(1, rx - lw / 2))}" fill="none" stroke="url(#${uid}-rim)" stroke-width="${round(lw)}"/>`;
  return [
    `<defs>\n${defs}\n</defs>`,
    `<g clip-path="url(#${uid}-clip)">`,
    base,
    `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" fill="url(#${uid}-scrim)"/>`,
    `</g>${rim}`,
  ].join("\n");
}

export type IconArtwork = {
  viewBox: { minX: number; minY: number; width: number; height: number };
  body: string;
};

export type IconSpec = {
  svg: string;
  bg?: string;
  fg?: string;
  scale?: number;
};

const ICON_VIEWBOX_RE = /\bviewBox\s*=\s*["']([^"']+)["']/i;
const ICON_DIM_RE = (name: "width" | "height") => new RegExp(`\\b${name}\\s*=\\s*["']([0-9.]+)(?:px)?["']`, "i");
const ICON_SVG_RE = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/i;

type SvgViewBox = IconArtwork["viewBox"];

function parseViewBoxAttr(attrs: string): SvgViewBox | undefined {
  const parts = attrs
    .match(ICON_VIEWBOX_RE)?.[1]
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts?.length !== 4 || !parts.every((n) => Number.isFinite(n))) return undefined;
  const [minX = 0, minY = 0, width = 0, height = 0] = parts;
  return width > 0 && height > 0 ? { minX, minY, width, height } : undefined;
}

function parseDimensionAttrs(attrs: string): SvgViewBox | undefined {
  const width = Number(attrs.match(ICON_DIM_RE("width"))?.[1]);
  const height = Number(attrs.match(ICON_DIM_RE("height"))?.[1]);
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
    ? { minX: 0, minY: 0, width, height }
    : undefined;
}

export function parseSvgArtwork(raw: string): IconArtwork {
  const match = raw.match(ICON_SVG_RE);
  if (!match) throw new Error("parseSvgArtwork: input does not contain an <svg> element");
  const attrs = match[1] ?? "";
  const viewBox = parseViewBoxAttr(attrs) ?? parseDimensionAttrs(attrs);
  if (!viewBox) throw new Error("parseSvgArtwork: <svg> is missing a valid viewBox or width/height");
  return { viewBox, body: (match[2] ?? "").trim() };
}

export function iconGlyph(artwork: IconArtwork, size: number, scale: number, fg: string): string {
  const { minX, minY, width, height } = artwork.viewBox;
  const s = (size * scale) / Math.max(width, height);
  const x = (size - width * s) / 2 - minX * s;
  const y = (size - height * s) / 2 - minY * s;
  return `<g transform="translate(${round(x)} ${round(y)}) scale(${Number(s.toFixed(4))})" fill="${fg}" color="${fg}">${artwork.body}</g>`;
}

export function iconTile(
  artwork: IconArtwork,
  size: number,
  opts: { bg: string; fg: string; scale: number; rx?: number; texture?: IngotTexture | null },
): string {
  const rx = opts.rx ?? (logoDefaults.corner / 100) * size;
  const bg = opts.texture
    ? ingotBackdrop(size, rx, opts.texture, rx === 0)
    : `<rect x="0" y="0" width="${round(size)}" height="${round(size)}"${rx > 0 ? ` rx="${round(rx)}"` : ""} fill="${opts.bg}"/>`;
  return [bg, iconGlyph(artwork, size, opts.scale, opts.fg)].join("\n");
}

export function tile(
  ctx: Ctx,
  page: Record<string, string>,
  symbol: string,
  size: number,
  texture?: IngotTexture | null,
): string {
  const look = logoDefaults;
  const fontSize = look.symbolSize * size;
  const { svg, ink } = symbolAndSquare(ctx, page, symbol, fontSize, texture ? "#fafafa" : undefined);
  const x = (size - ink.width) / 2;
  const y = size / 2 - (ink.top + ink.bottom) / 2;
  const rx = (look.corner / 100) * size;
  const bg = texture
    ? ingotBackdrop(size, rx, texture, false)
    : `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" rx="${round(rx)}" ${lookPaint(ctx, page, look.tile)}/>`;
  return [bg, svg(x, y)].join("\n");
}

export function wordmark(
  ctx: Ctx,
  page: Record<string, string>,
  name: string,
  size: number,
): { svg: (x: number, y: number) => string; ink: { left: number; width: number; top: number; bottom: number } } {
  const look = logoDefaults;
  const square = look.shape === "none" ? 0 : look.size * size;
  const gap = look.gap * size;
  const run = outlinedRun(ctx, name, size);
  const ink = {
    left: run.ink.left,
    width: run.ink.width + gap + square,
    top: Math.min(run.ink.top, -square),
    bottom: Math.max(run.ink.bottom, 0),
  };
  const svg = (x: number, y: number) => {
    const out = [
      `<path transform="translate(${round(x - run.ink.left)} ${round(y)})" d="${run.d}" ${lookPaint(ctx, page, look.color)}/>`,
    ];
    if (square > 0) {
      out.push(
        `<rect x="${round(x + run.ink.width + gap)}" y="${round(y - square)}" width="${round(square)}" height="${round(square)}" ${lookPaint(ctx, page, look.square)}/>`,
      );
    }
    return out.join("\n");
  };
  return { svg, ink };
}

export function svgDocument(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(width)} ${round(height)}">\n${body}\n</svg>\n`;
}

export function png(ctx: Ctx, svg: string, width: number): Promise<Buffer> {
  const rendered = new ctx.Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { loadSystemFonts: false },
  }).render();
  const pipeline =
    rendered.pixels && rendered.width && rendered.height
      ? sharp(rendered.pixels, {
          raw: { width: rendered.width, height: rendered.height, channels: 4, premultiplied: true },
        })
      : sharp(rendered.asPng());
  return pipeline.png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 }).toBuffer();
}
