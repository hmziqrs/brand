import { logoDefaults } from "../../../packages/brand-core/src/logo.ts";

export type ResvgOptions = {
  font?: {
    fontFiles?: string[];
    fontBuffers?: Uint8Array[];
    loadSystemFonts?: boolean;
    defaultFontFamily?: string;
  };
};

export type RenderedLike = {
  asPng(): Uint8Array;
  pixels?: Uint8Array;
  width?: number;
  height?: number;
};

export type ResvgLike = {
  getBBox(): { x: number; y: number; width: number; height: number } | undefined;
  render(): RenderedLike;
};

export type ResvgConstructor = new (svg: string, options?: ResvgOptions) => ResvgLike;

export type RenderAsyncFn = (svg: string | Buffer, options?: ResvgOptions) => Promise<RenderedLike>;

export type Ctx = {
  Resvg: ResvgConstructor;
  renderAsync?: RenderAsyncFn;
  encodePng?: (rendered: RenderedLike, width: number, height: number) => Promise<Buffer>;
  fontFiles?: string[];
  fontBuffers?: Uint8Array[];
  color: (tokens: Record<string, string>, name: string) => Color;
  svgPaint: (c: Color, as?: "fill" | "stroke") => string;
};
type Color = { rgb: [number, number, number]; alpha: number };

export const resvgOptions = (ctx: Ctx): ResvgOptions => ({
  font: {
    ...(ctx.fontFiles ? { fontFiles: ctx.fontFiles } : {}),
    ...(ctx.fontBuffers ? { fontBuffers: ctx.fontBuffers } : {}),
    loadSystemFonts: false,
    defaultFontFamily: sans,
  },
});

const fontBufferIds = new WeakMap<Uint8Array, number>();
let nextFontBufferId = 1;

function fontKey(ctx: Ctx): string {
  if (ctx.fontFiles?.length) return ctx.fontFiles.join("\0");
  if (!ctx.fontBuffers?.length) return "";
  return ctx.fontBuffers
    .map((buf) => {
      let id = fontBufferIds.get(buf);
      if (id === undefined) {
        id = nextFontBufferId++;
        fontBufferIds.set(buf, id);
      }
      return String(id);
    })
    .join(",");
}

export type Measured = { left: number; width: number; top: number; bottom: number };

const sans = "Onest";
const round = (x: number) => Number(x.toFixed(2));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type TextOptions = { size: number; weight?: number; tracking?: number };

const fontAttrs = (o: TextOptions) =>
  `font-family="${sans}" font-weight="${o.weight ?? 400}" font-size="${round(o.size)}" letter-spacing="${round((o.tracking ?? 0) * o.size)}"`;

const MAX_MEASUREMENTS = 4096;
const measurements = new Map<string, Measured>();

export function measure(ctx: Ctx, content: string, o: TextOptions): Measured {
  const key = `${fontKey(ctx)}|${content}|${fontAttrs(o)}`;
  const hit = measurements.get(key);
  if (hit) return hit;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text x="0" y="0" ${fontAttrs(o)}>${esc(content)}</text></svg>`;
  const bbox = new ctx.Resvg(svg, resvgOptions(ctx)).getBBox();
  if (!bbox) throw new Error(`Could not measure ${JSON.stringify(content)}`);
  const m = { left: bbox.x, width: bbox.width, top: bbox.y, bottom: bbox.y + bbox.height };
  if (measurements.size >= MAX_MEASUREMENTS) {
    const oldest = measurements.keys().next().value;
    if (oldest !== undefined) measurements.delete(oldest);
  }
  measurements.set(key, m);
  return m;
}

export function text(ctx: Ctx, str: string, at: { x: number; y: number }, o: TextOptions, paint: string): string {
  return `<text x="${round(at.x - measure(ctx, str, o).left)}" y="${round(at.y)}" ${fontAttrs(o)} ${paint}>${esc(str)}</text>`;
}

export function wrap(ctx: Ctx, str: string, o: TextOptions, maxWidth: number): string[] {
  const words = str.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(ctx, next, o).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const pagePaints = new WeakMap<Record<string, string>, Map<string, string>>();

export function cachedPaint(
  ctx: Ctx,
  page: Record<string, string>,
  token: string,
  as: "fill" | "stroke" = "fill",
): string {
  let cache = pagePaints.get(page);
  if (!cache) {
    cache = new Map();
    pagePaints.set(page, cache);
  }
  const key = `${as}:${token}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const paint = ctx.svgPaint(ctx.color(page, token), as);
  cache.set(key, paint);
  return paint;
}

function lookPaint(ctx: Ctx, page: Record<string, string>, name: string): string {
  const token = name === "current" ? "foreground" : name;
  return cachedPaint(ctx, page, token);
}

export function symbolAndSquare(
  ctx: Ctx,
  page: Record<string, string>,
  symbol: string,
  fontSize: number,
): { svg: (x: number, y: number) => string; ink: { width: number; top: number; bottom: number } } {
  const look = logoDefaults;
  const square = look.markSize * fontSize;
  const gap = look.gap * fontSize;
  const letters = measure(ctx, symbol, { size: fontSize, weight: look.weight, tracking: look.tracking });
  const ink = {
    width: letters.width + gap + square,
    top: Math.min(letters.top, -square),
    bottom: Math.max(letters.bottom, 0),
  };
  const svg = (x: number, y: number) =>
    [
      text(
        ctx,
        symbol,
        { x, y },
        { size: fontSize, weight: look.weight, tracking: look.tracking },
        lookPaint(ctx, page, look.symbol),
      ),
      `<rect x="${round(x + letters.width + gap)}" y="${round(y - square)}" width="${round(square)}" height="${round(square)}" ${lookPaint(ctx, page, look.markSquare)}/>`,
    ].join("\n");
  return { svg, ink };
}

export function mark(ctx: Ctx, page: Record<string, string>, symbol: string, size: number): string {
  const look = logoDefaults;
  const fontSize = look.symbolSize * size;
  const { svg, ink } = symbolAndSquare(ctx, page, symbol, fontSize);
  const x = (size - ink.width) / 2;
  const y = size / 2 - (ink.top + ink.bottom) / 2;
  return [
    `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" rx="${round((look.corner / 100) * size)}" ${lookPaint(ctx, page, look.tile)}/>`,
    svg(x, y),
  ].join("\n");
}

export function wordmark(
  ctx: Ctx,
  page: Record<string, string>,
  name: string,
  o: TextOptions,
): { svg: (x: number, y: number) => string; width: number; bottom: number } {
  const look = logoDefaults;
  const square = look.shape === "none" ? 0 : look.size * o.size;
  const gap = look.gap * o.size;
  const letters = measure(ctx, name, { size: o.size, weight: look.weight, tracking: look.tracking });
  const svg = (x: number, y: number) => {
    const out = [
      text(
        ctx,
        name,
        { x, y },
        { size: o.size, weight: look.weight, tracking: look.tracking },
        lookPaint(ctx, page, look.color),
      ),
    ];
    if (square > 0) {
      out.push(
        `<rect x="${round(x + letters.width + gap)}" y="${round(y - square)}" width="${round(square)}" height="${round(square)}" ${lookPaint(ctx, page, look.square)}/>`,
      );
    }
    return out.join("\n");
  };
  return { svg, width: letters.width + gap + square, bottom: Math.max(letters.bottom, 0) };
}

export function background(ctx: Ctx, page: Record<string, string>, width: number, height: number): string {
  return `<rect x="0" y="0" width="${round(width)}" height="${round(height)}" ${cachedPaint(ctx, page, "background")}/>`;
}

export function svgDocument(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n${body}\n</svg>\n`;
}

function toBuffer(bytes: Uint8Array): Buffer {
  return Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

export function png(ctx: Ctx, width: number, height: number, body: string): Buffer {
  const svg = svgDocument(width, height, body);
  return toBuffer(new ctx.Resvg(svg, resvgOptions(ctx)).render().asPng());
}

export async function pngAsync(ctx: Ctx, width: number, height: number, body: string): Promise<Buffer> {
  const svg = svgDocument(width, height, body);
  const rendered = ctx.renderAsync
    ? await ctx.renderAsync(svg, resvgOptions(ctx))
    : new ctx.Resvg(svg, resvgOptions(ctx)).render();
  if (ctx.encodePng) return ctx.encodePng(rendered, width, height);
  return toBuffer(rendered.asPng());
}
