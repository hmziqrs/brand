import { ingotScrim, ingotTone, logoDefaults } from "@hmziqrs/brand-core/logo";
import { iconPalette, surfaceColors } from "./palette.ts";
import { isMaterialSurface, type IconArtwork, type IconConfig, type IconShape, type IconSurface } from "./types.ts";

const SVG_TAG_RE = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/i;
const VIEWBOX_RE = /\bviewBox\s*=\s*["']([^"']+)["']/i;
const DIM_RE = (name: "width" | "height") => new RegExp(`\\b${name}\\s*=\\s*["']([0-9.]+)(?:px)?["']`, "i");
const SCRIPT_RE = /<script\b[\s\S]*?<\/script>/gi;
const FOREIGN_RE = /<foreignObject\b[\s\S]*?<\/foreignObject>/gi;
const EVENT_ATTR_RE = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const JS_HREF_RE = /\s+(?:xlink:)?href\s*=\s*["']\s*javascript:[^"']*["']/gi;

const round = (n: number): number => Number(n.toFixed(2));

const escapeXml = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function parseViewBoxAttr(attrs: string): IconArtwork["viewBox"] | undefined {
  const parts = attrs
    .match(VIEWBOX_RE)?.[1]
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts?.length !== 4 || !parts.every((n) => Number.isFinite(n))) return undefined;
  const [minX = 0, minY = 0, width = 0, height = 0] = parts;
  return width > 0 && height > 0 ? { minX, minY, width, height } : undefined;
}

function parseDimensionAttrs(attrs: string): IconArtwork["viewBox"] | undefined {
  const width = Number(attrs.match(DIM_RE("width"))?.[1]);
  const height = Number(attrs.match(DIM_RE("height"))?.[1]);
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
    ? { minX: 0, minY: 0, width, height }
    : undefined;
}

function sanitizeSvgBody(body: string): string {
  return body.replace(SCRIPT_RE, "").replace(FOREIGN_RE, "").replace(EVENT_ATTR_RE, "").replace(JS_HREF_RE, "").trim();
}

let lastRawSvg: string | undefined;
let lastParsedSvg: IconArtwork | null = null;

export function parseSvgArtwork(raw: string): IconArtwork | null {
  if (raw === lastRawSvg) return lastParsedSvg;
  lastRawSvg = raw;
  const match = raw.match(SVG_TAG_RE);
  if (!match) return (lastParsedSvg = null);
  const attrs = match[1] ?? "";
  const viewBox = parseViewBoxAttr(attrs) ?? parseDimensionAttrs(attrs);
  if (!viewBox) return (lastParsedSvg = null);
  const body = sanitizeSvgBody(match[2] ?? "");
  return (lastParsedSvg = body ? { viewBox, body } : null);
}

export function cornerRadius(shape: IconShape, size: number): number {
  if (shape === "circle") return size / 2;
  if (shape === "rounded") return (logoDefaults.corner / 100) * size;
  return 0;
}

function shapeElement(shape: IconShape, size: number, inset = 0, extra = ""): string {
  const attr = extra ? ` ${extra}` : "";
  if (shape === "circle") {
    const half = round(size / 2);
    const r = round(Math.max(1, size / 2 - inset));
    return `<circle cx="${half}" cy="${half}" r="${r}"${attr}/>`;
  }
  const side = round(Math.max(1, size - inset * 2));
  const rx = round(Math.max(0, cornerRadius(shape, size) - inset));
  const rxAttr = rx > 0 ? ` rx="${rx}"` : "";
  return `<rect x="${round(inset)}" y="${round(inset)}" width="${side}" height="${side}"${rxAttr}${attr}/>`;
}

function materialBackdrop(
  material: string,
  shape: IconShape,
  size: number,
  textureDataUri: string | undefined,
  uid: string,
): { defs: string[]; body: string[] } {
  const { center, edge } = ingotScrim(material);
  const clip = `<clipPath id="${uid}-clip">${shapeElement(shape, size)}</clipPath>`;
  const scrim = [
    `<radialGradient id="${uid}-scrim" cx="50%" cy="50%" r="72%">`,
    `<stop offset="8%" stop-color="${iconPalette.black}" stop-opacity="${center}"/>`,
    `<stop offset="100%" stop-color="${iconPalette.black}" stop-opacity="${edge}"/>`,
    `</radialGradient>`,
  ].join("");
  const fillLayer = textureDataUri
    ? `<image href="${textureDataUri}" x="0" y="0" width="${round(size)}" height="${round(size)}" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" fill="${ingotTone(material)}"/>`;
  const rimWidth = Math.max(1, size * 0.016);
  const rimGrad = [
    `<linearGradient id="${uid}-rim" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `<stop offset="0%" stop-color="${iconPalette.white}" stop-opacity="0.28"/>`,
    `<stop offset="50%" stop-color="${iconPalette.white}" stop-opacity="0.08"/>`,
    `<stop offset="100%" stop-color="${iconPalette.black}" stop-opacity="0.42"/>`,
    `</linearGradient>`,
  ].join("");
  const rim =
    shape === "square"
      ? []
      : [
          shapeElement(
            shape,
            size,
            rimWidth / 2,
            `fill="none" stroke="url(#${uid}-rim)" stroke-width="${round(rimWidth)}"`,
          ),
        ];
  return {
    defs: [clip, scrim, ...(shape === "square" ? [] : [rimGrad])],
    body: [
      `<g clip-path="url(#${uid}-clip)">`,
      fillLayer,
      `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" fill="url(#${uid}-scrim)"/>`,
      `</g>`,
      ...rim,
    ],
  };
}

function renderSvgArtworkLayer(artwork: IconArtwork, size: number, scale: number, fg: string): string {
  const { minX, minY, width, height } = artwork.viewBox;
  const s = (size * scale) / Math.max(width, height);
  const x = (size - width * s) / 2 - minX * s;
  const y = (size - height * s) / 2 - minY * s;
  return `<g transform="translate(${round(x)} ${round(y)}) scale(${Number(s.toFixed(4))})" fill="${fg}" color="${fg}">${artwork.body}</g>`;
}

interface MonogramSvgOptions {
  symbol: string;
  size: number;
  symbolScale: number;
  fg: string;
  squareColor: string;
}

function renderMonogramLayer(opts: MonogramSvgOptions): string {
  const { symbol, size, symbolScale, fg, squareColor } = opts;
  const text = (symbol.trim() || "Hq").slice(0, 3);
  const fontSize = size * symbolScale;
  const square = fontSize * logoDefaults.markSize;
  const gap = fontSize * logoDefaults.gap;
  const charFactor = text.length === 1 ? 0.68 : text.length === 2 ? 0.61 : 0.56;
  const approxTextWidth = text.length * fontSize * charFactor;
  const totalWidth = approxTextWidth + gap + square;
  const baselineY = size / 2 + fontSize * 0.34;
  const textCenterX = size / 2 - (gap + square) / 2;
  const squareX = size / 2 + totalWidth / 2 - square;
  const squareY = baselineY - square;
  return [
    `<text x="${round(textCenterX)}" y="${round(baselineY)}" text-anchor="middle" font-family="Onest, system-ui, -apple-system, sans-serif" font-weight="600" font-size="${round(fontSize)}" letter-spacing="${round(fontSize * logoDefaults.tracking)}" fill="${fg}">${escapeXml(text)}</text>`,
    `<rect x="${round(squareX)}" y="${round(squareY)}" width="${round(square)}" height="${round(square)}" fill="${squareColor}"/>`,
  ].join("\n");
}

export interface BuildSvgOptions {
  size: number;
  textureDataUri?: string;
  shapeOverride?: IconShape;
  surfaceOverride?: IconSurface;
  scaleOverride?: number;
  uid?: string;
}

export function buildIconSvg(config: IconConfig, options: BuildSvgOptions): string {
  const size = options.size;
  const shape = options.shapeOverride ?? config.shape;
  const surface = options.surfaceOverride ?? config.surface;
  const colors = surfaceColors(surface);
  const uid = options.uid ?? `hmziq-icon-${shape}-${Math.round(size)}`;

  const defs: string[] = [];
  const layers: string[] = [];

  if (isMaterialSurface(surface)) {
    const backdrop = materialBackdrop(surface, shape, size, options.textureDataUri, uid);
    defs.push(...backdrop.defs);
    layers.push(...backdrop.body);
  } else {
    layers.push(shapeElement(shape, size, 0, `fill="${colors.bg}"`));
  }

  const parsed = config.source === "svg" ? parseSvgArtwork(config.svgRaw) : null;
  if (parsed) {
    layers.push(renderSvgArtworkLayer(parsed, size, options.scaleOverride ?? config.svgScale, colors.fg));
  } else {
    layers.push(
      renderMonogramLayer({
        symbol: config.symbol,
        size,
        symbolScale: options.scaleOverride ?? logoDefaults.symbolSize,
        fg: colors.fg,
        squareColor: colors.square,
      }),
    );
  }

  const defsBlock = defs.length ? `<defs>\n${defs.join("\n")}\n</defs>\n` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(size)} ${round(size)}">\n${defsBlock}${layers.join("\n")}\n</svg>\n`;
}
