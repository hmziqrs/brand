// Shared drawing for the logos target (assets.md phase 2): the tile, the
// wordmark and the lockup, drawn from the logo recipe in brand-core
// (`logo.ts` defaults) and resolved theme colors, exactly like the social
// templates draw their copies — no logo measurement and no hex value is
// typed here. The letters are outlined through the static font instead of
// written as `<text>`, so every export looks right anywhere, without the
// font installed (assets.md, "Exported SVGs have resolved colors and
// outlined text"), and the SVG and the PNG of the same logo come out of one
// code path.
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { ingotScrim, logoDefaults } from "../../../packages/brand-core/src/logo.ts"

const texturesDir = fileURLToPath(new URL("../../../packages/brand-core/shader-textures/", import.meta.url))

export type IngotTexture = {
  id: string
  dataUri: string
  toneHex: string
  scrim: { center: number; edge: number }
}

const textureCache = new Map<string, Promise<IngotTexture>>()

export function loadIngotTexture(material: string): Promise<IngotTexture> {
  const cached = textureCache.get(material)
  if (cached) return cached
  const pending = (async () => {
    const file = `${texturesDir}${material}-480.webp`
    const [jpeg, raw] = await Promise.all([
      sharp(file).extract({ left: 0, top: 0, width: 264, height: 264 }).jpeg({ quality: 88 }).toBuffer(),
      sharp(file).resize(48, 48).raw().toBuffer(),
    ])
    let r = 0
    let g = 0
    let b = 0
    const n = raw.length / 3
    for (let i = 0; i < raw.length; i += 3) {
      r += raw[i]
      g += raw[i + 1]
      b += raw[i + 2]
    }
    const hex = (v: number) => Math.round(v / n).toString(16).padStart(2, "0")
    return {
      id: material,
      dataUri: `data:image/jpeg;base64,${jpeg.toString("base64")}`,
      toneHex: `#${hex(r)}${hex(g)}${hex(b)}`,
      scrim: ingotScrim(material),
    }
  })()
  textureCache.set(material, pending)
  return pending
}

type Color = { rgb: [number, number, number]; alpha: number }

/** A text run's outlines: its path data and its exact ink box. */
type OutlinePath = { toPathData(decimalPlaces: number): string; getBoundingBox(): { x1: number; y1: number; x2: number; y2: number } }
type OutlineFont = {
  getPath(text: string, x: number, y: number, size: number, opts: { kerning: boolean; letterSpacing: number }): OutlinePath
}

/** What the engine hands the render: the resolver, the paints, the renderer
 *  and the outlined font. Same shape as the social target's Ctx, minus the
 *  pieces logos never use. */
export type Ctx = {
  Resvg: new (svg: string, options: unknown) => ResvgLike
  outlineFont: OutlineFont
  color: (tokens: Record<string, string>, name: string) => Color
  svgPaint: (c: Color, as?: "fill" | "stroke") => string
}
type ResvgLike = { render(): { asPng(): Buffer } }

/** A text run's ink, measured from the outlines themselves: `left`, `top`
 *  and `bottom` are relative to a baseline at y = 0 and a left edge at x = 0
 *  (top above the baseline is negative), like the social `Measured`. */
export type Measured = { left: number; width: number; top: number; bottom: number }

const round = (x: number) => Number(x.toFixed(2))

/** A text run as an outlined `<path>`, and its ink box. */
export function outlinedRun(ctx: Ctx, text: string, size: number): { d: string; ink: Measured } {
  const look = logoDefaults
  const path = ctx.outlineFont.getPath(text, 0, 0, size, { kerning: true, letterSpacing: look.tracking })
  const bb = path.getBoundingBox()
  return { d: path.toPathData(2), ink: { left: bb.x1, width: bb.x2 - bb.x1, top: bb.y1, bottom: bb.y2 } }
}

/** Resolves a look color ("current" is the page's text color) to a paint. */
export function lookPaint(ctx: Ctx, page: Record<string, string>, name: string): string {
  const token = name === "current" ? "foreground" : name
  return ctx.svgPaint(ctx.color(page, token))
}

/**
 * The symbol and the orange square — the mark's content, without the tile —
 * sized to a `fontSize` for the symbol letters, exactly as the social
 * templates and the `Mark` component draw it. The square sits on the
 * baseline after the last letter. Returns the SVG plus the ink box, so
 * callers center it by its ink.
 */
export function symbolAndSquare(
  ctx: Ctx,
  page: Record<string, string>,
  symbol: string,
  fontSize: number,
  symbolFill?: string,
): { svg: (x: number, y: number) => string; ink: { width: number; top: number; bottom: number } } {
  const look = logoDefaults
  const square = look.markSize * fontSize
  const gap = look.gap * fontSize
  const run = outlinedRun(ctx, symbol, fontSize)
  const ink = {
    width: run.ink.width + gap + square,
    top: Math.min(run.ink.top, -square),
    bottom: Math.max(run.ink.bottom, 0),
  }
  const paint = symbolFill ? `fill="${symbolFill}"` : lookPaint(ctx, page, look.symbol)
  const svg = (x: number, y: number) =>
    [
      `<path transform="translate(${round(x - run.ink.left)} ${round(y)})" d="${run.d}" ${paint}/>`,
      `<rect x="${round(x + run.ink.width + gap)}" y="${round(y - square)}" width="${round(square)}" height="${round(square)}" ${lookPaint(ctx, page, look.markSquare)}/>`,
    ].join("\n")
  return { svg, ink }
}

export function ingotBackdrop(size: number, rx: number, texture: IngotTexture, fullBleed = false): string {
  const uid = `ingot-${texture.id}-${Math.round(size)}${fullBleed ? "-fb" : ""}`
  const lw = Math.max(1, size * 0.018)
  const clipRect = fullBleed
    ? `<rect x="0" y="0" width="${round(size)}" height="${round(size)}"/>`
    : `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" rx="${round(rx)}"/>`
  const base =
    size <= 24
      ? `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" fill="${texture.toneHex}"/>`
      : `<image href="${texture.dataUri}" x="0" y="0" width="${round(size)}" height="${round(size)}" preserveAspectRatio="xMidYMid slice"/>`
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
  ].join("\n")
  const rim = fullBleed
    ? ""
    : `\n<rect x="${round(lw / 2)}" y="${round(lw / 2)}" width="${round(size - lw)}" height="${round(size - lw)}" rx="${round(Math.max(1, rx - lw / 2))}" fill="none" stroke="url(#${uid}-rim)" stroke-width="${round(lw)}"/>`
  return [
    `<defs>\n${defs}\n</defs>`,
    `<g clip-path="url(#${uid}-clip)">`,
    base,
    `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" fill="url(#${uid}-scrim)"/>`,
    `</g>${rim}`,
  ].join("\n")
}

export function tile(ctx: Ctx, page: Record<string, string>, symbol: string, size: number, texture?: IngotTexture | null): string {
  const look = logoDefaults
  const fontSize = look.symbolSize * size
  const { svg, ink } = symbolAndSquare(ctx, page, symbol, fontSize, texture ? "#fafafa" : undefined)
  const x = (size - ink.width) / 2
  const y = size / 2 - (ink.top + ink.bottom) / 2
  const rx = (look.corner / 100) * size
  const bg = texture ? ingotBackdrop(size, rx, texture, false) : `<rect x="0" y="0" width="${round(size)}" height="${round(size)}" rx="${round(rx)}" ${lookPaint(ctx, page, look.tile)}/>`
  return [bg, svg(x, y)].join("\n")
}

/**
 * The wordmark: the name in Onest 600 ending in the orange square, from the
 * logo recipe, drawn on a baseline. Returns the drawing and its ink box, so
 * callers place it and wrap a tight viewBox around it.
 */
export function wordmark(ctx: Ctx, page: Record<string, string>, name: string, size: number): { svg: (x: number, y: number) => string; ink: { left: number; width: number; top: number; bottom: number } } {
  const look = logoDefaults
  const square = look.shape === "none" ? 0 : look.size * size
  const gap = look.gap * size
  const run = outlinedRun(ctx, name, size)
  const ink = {
    left: run.ink.left,
    width: run.ink.width + gap + square,
    top: Math.min(run.ink.top, -square),
    bottom: Math.max(run.ink.bottom, 0),
  }
  const svg = (x: number, y: number) => {
    const out = [`<path transform="translate(${round(x - run.ink.left)} ${round(y)})" d="${run.d}" ${lookPaint(ctx, page, look.color)}/>`]
    if (square > 0) {
      out.push(
        `<rect x="${round(x + run.ink.width + gap)}" y="${round(y - square)}" width="${round(square)}" height="${round(square)}" ${lookPaint(ctx, page, look.square)}/>`,
      )
    }
    return out.join("\n")
  }
  return { svg, ink }
}

/** Wraps a drawing in an SVG document with a tight viewBox. */
export function svgDocument(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(width)} ${round(height)}">\n${body}\n</svg>\n`
}

/** Rasterizes an SVG to a PNG the given number of pixels wide (the height
 *  follows the viewBox, so square art stays square). */
export function png(ctx: Ctx, svg: string, width: number): Buffer {
  return new ctx.Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng()
}
