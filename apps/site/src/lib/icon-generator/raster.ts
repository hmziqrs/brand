import { ingotScrim, ingotTone, logoDefaults } from "@hmziqrs/brand-core/logo";
import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
import { iconPalette, surfaceColors } from "./palette.ts";
import { buildIconSvg, cornerRadius, parseSvgArtwork } from "./svg.ts";
import { isMaterialSurface, type IconConfig, type IconShape, type IconSurface, type MaterialSurface } from "./types.ts";

export interface LoadedTexture {
  image: HTMLImageElement;
  dataUri: string;
}

const textureCache = new Map<MaterialSurface, Promise<LoadedTexture>>();

function hexWithAlpha(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const byte = Math.round(clamped * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${byte}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function imageToSquareDataUri(img: HTMLImageElement, side = 320): string {
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const crop = Math.min(img.naturalWidth || side, img.naturalHeight || side);
  ctx.drawImage(img, 0, 0, crop, crop, 0, 0, side, side);
  return canvas.toDataURL("image/jpeg", 0.88);
}

export function loadTexture(material: MaterialSurface): Promise<LoadedTexture> {
  const cached = textureCache.get(material);
  if (cached) return cached;
  const poster = shaderPosters[material];
  const pending = (async () => {
    if (!poster?.src) throw new Error(`Missing texture poster for ${material}`);
    const image = await loadImage(poster.src);
    const dataUri = imageToSquareDataUri(image);
    return { image, dataUri };
  })();
  textureCache.set(material, pending);
  pending.catch(() => textureCache.delete(material));
  return pending;
}

function traceShape(ctx: CanvasRenderingContext2D, shape: IconShape, size: number, inset = 0): void {
  ctx.beginPath();
  if (shape === "circle") {
    const half = size / 2;
    ctx.arc(half, half, Math.max(1, half - inset), 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  const side = Math.max(1, size - inset * 2);
  const r = Math.max(0, cornerRadius(shape, size) - inset);
  if (r <= 0) {
    ctx.rect(inset, inset, side, side);
    return;
  }
  ctx.roundRect(inset, inset, side, side, r);
}

function drawMaterialBackdrop(
  ctx: CanvasRenderingContext2D,
  material: MaterialSurface,
  shape: IconShape,
  size: number,
  texture: LoadedTexture | null,
): void {
  ctx.save();
  traceShape(ctx, shape, size);
  ctx.clip();
  if (texture && size > 24) {
    const crop = Math.min(texture.image.naturalWidth || size, texture.image.naturalHeight || size);
    ctx.drawImage(texture.image, 0, 0, crop, crop, 0, 0, size, size);
  } else {
    ctx.fillStyle = ingotTone(material);
    ctx.fillRect(0, 0, size, size);
  }
  const { center, edge } = ingotScrim(material);
  const scrim = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.72);
  scrim.addColorStop(0, hexWithAlpha(iconPalette.black, center));
  scrim.addColorStop(1, hexWithAlpha(iconPalette.black, edge));
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  if (shape === "square") return;
  const lw = Math.max(1, size * 0.016);
  const rim = ctx.createLinearGradient(0, 0, size, size);
  rim.addColorStop(0, hexWithAlpha(iconPalette.white, 0.28));
  rim.addColorStop(0.5, hexWithAlpha(iconPalette.white, 0.08));
  rim.addColorStop(1, hexWithAlpha(iconPalette.black, 0.42));
  ctx.save();
  traceShape(ctx, shape, size, lw / 2);
  ctx.strokeStyle = rim;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

interface MonogramDrawOptions {
  size: number;
  scale: number;
  fg: string;
  squareColor: string;
}

function drawMonogram(ctx: CanvasRenderingContext2D, config: IconConfig, opts: MonogramDrawOptions): void {
  const { size, scale, fg, squareColor } = opts;
  const text = (config.symbol.trim() || "Hq").slice(0, 3);
  const fontSize = size * scale;
  const square = fontSize * logoDefaults.markSize;
  const gap = fontSize * logoDefaults.gap;
  ctx.save();
  ctx.font = `600 ${fontSize}px Onest, system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const metrics = ctx.measureText(text);
  const textWidth = metrics.width;
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.72;
  const descent = metrics.actualBoundingBoxDescent || 0;
  const totalWidth = textWidth + gap + square;
  const startX = (size - totalWidth) / 2;
  const baselineY = size / 2 + (ascent - descent) / 2;
  ctx.fillStyle = fg;
  ctx.fillText(text, startX, baselineY);
  ctx.fillStyle = squareColor;
  ctx.fillRect(startX + textWidth + gap, baselineY - square, square, square);
  ctx.restore();
}

async function drawCustomSvg(
  ctx: CanvasRenderingContext2D,
  config: IconConfig,
  size: number,
  scale: number,
  fg: string,
): Promise<void> {
  const artwork = parseSvgArtwork(config.svgRaw);
  if (!artwork) return;
  const { minX, minY, width, height } = artwork.viewBox;
  const s = (size * scale) / Math.max(width, height);
  const x = (size - width * s) / 2 - minX * s;
  const y = (size - height * s) / 2 - minY * s;
  const standalone = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)})" fill="${fg}" color="${fg}">${artwork.body}</g></svg>`;
  const blob = new Blob([standalone], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    ctx.drawImage(img, 0, 0, size, size);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface RenderPngOptions {
  size: number;
  shapeOverride?: IconShape;
  surfaceOverride?: IconSurface;
  scaleOverride?: number;
}

function canvasToBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Canvas failed to encode PNG"));
        return;
      }
      blob
        .arrayBuffer()
        .then((buf) => resolve(new Uint8Array(buf)))
        .catch(reject);
    }, "image/png");
  });
}

export async function renderIconPng(config: IconConfig, options: RenderPngOptions): Promise<Uint8Array> {
  if ("fonts" in document) {
    await document.fonts.ready;
  }
  const size = options.size;
  const shape = options.shapeOverride ?? config.shape;
  const surface = options.surfaceOverride ?? config.surface;
  const colors = surfaceColors(surface);
  const texture = isMaterialSurface(surface) ? await loadTexture(surface) : null;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");

  if (isMaterialSurface(surface)) {
    drawMaterialBackdrop(ctx, surface, shape, size, texture);
  } else {
    traceShape(ctx, shape, size);
    ctx.fillStyle = colors.bg;
    ctx.fill();
  }

  ctx.save();
  traceShape(ctx, shape, size);
  ctx.clip();
  const hasSvg = config.source === "svg" && parseSvgArtwork(config.svgRaw) !== null;
  if (hasSvg) {
    await drawCustomSvg(ctx, config, size, options.scaleOverride ?? config.svgScale, colors.fg);
  } else {
    drawMonogram(ctx, config, {
      size,
      scale: options.scaleOverride ?? logoDefaults.symbolSize,
      fg: colors.fg,
      squareColor: colors.square,
    });
  }
  ctx.restore();

  return canvasToBytes(canvas);
}

export async function buildStandaloneSvg(
  config: IconConfig,
  options: Omit<RenderPngOptions, "size"> & { size: number },
): Promise<string> {
  const surface = options.surfaceOverride ?? config.surface;
  const texture = isMaterialSurface(surface) ? await loadTexture(surface) : null;
  return buildIconSvg(config, {
    ...options,
    textureDataUri: texture?.dataUri,
  });
}
