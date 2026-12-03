// Icon pack (assets.md phase 3): the files a site's public/ folder gets.
// site.webmanifest and head.html carry the kits' SiteHead tags, with colors resolved from theme.css.
import { resolve, toHex } from "../../../packages/brand-core/src/color.ts"
import { hmziqMaterial as materialForSymbol } from "../../../packages/brand-core/src/presets/hmziq.ts"
import { logoDefaults } from "../../../packages/brand-core/src/logo.ts"

import { ingotBackdrop, loadIngotTexture, lookPaint, png, svgDocument, symbolAndSquare, tile, type Ctx, type IngotTexture } from "./parts.ts"
import { settings } from "./settings.ts"

type Theme = { dark: Record<string, string>; light: Record<string, string> }

export type FullCtx = Ctx & { theme: Theme; toHex: typeof toHex; pngToIco: (pngs: Buffer[]) => Promise<Buffer>; fontFiles: string[] }

/** The pack's file names in a stable order. head.html is pasted into pages, not served.
 *  favicon-light.svg exists only for bare marks (no material); light pages swap to it. */
export const packFileNames = [
  "favicon.svg",
  "favicon-light.svg",
  ...settings.faviconPngSizes.map((s) => `favicon-${s}.png`),
  "favicon.ico",
  "apple-touch-icon.png",
  ...settings.androidSizes.map((s) => `icon-${s}.png`),
  "maskable-512.png",
  "site.webmanifest",
  "head.html",
]

/** Symbol and square centered in a `content` share of the tile (the maskable safe zone); the background fills the rest. */
function fullBleed(ctx: FullCtx, page: Record<string, string>, symbol: string, size: number, content: number, texture: IngotTexture | null): Buffer {
  const probe = symbolAndSquare(ctx, page, symbol, 100, texture ? "#fafafa" : undefined)
  const scale = (content * size) / Math.max(probe.ink.width, probe.ink.bottom - probe.ink.top)
  const x = size / 2 - (probe.ink.width * scale) / 2
  const y = size / 2 - ((probe.ink.top + probe.ink.bottom) / 2) * scale
  const bg = texture ? ingotBackdrop(size, 0, texture, true) : `<rect x="0" y="0" width="${size}" height="${size}" ${lookPaint(ctx, page, logoDefaults.tile)}/>`
  const svg = svgDocument(size, size, [
    bg,
    `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(4)})">${probe.svg(0, 0)}</g>`,
  ].join("\n"))
  return png(ctx, svg, size)
}

/** The dark page with its background and foreground swapped: a dark tile with light letters, for light pages. */
export function swappedPage(dark: Record<string, string>): Record<string, string> {
  return { ...dark, "--background": resolve(dark, "foreground"), "--foreground": resolve(dark, "background") }
}

export async function packFiles(ctx: FullCtx, site: { name: string; symbol: string; material?: string | null }): Promise<Record<string, Buffer | string>> {
  const page = ctx.theme.dark
  const symbol = site.symbol
  const material = site.material === undefined ? materialForSymbol(symbol) : site.material
  const texture = material ? await loadIngotTexture(material) : null

  const faviconPngs = settings.faviconPngSizes.map((s) => png(ctx, svgDocument(s, s, tile(ctx, page, symbol, s, texture)), s))
  const files: Record<string, Buffer | string> = {
    "favicon.svg": svgDocument(settings.faviconViewBox, settings.faviconViewBox, tile(ctx, page, symbol, settings.faviconViewBox, texture)),
    // A metal tile reads on both page colors; a bare tile gets a swapped twin for light pages.
    ...(material
      ? {}
      : { "favicon-light.svg": svgDocument(settings.faviconViewBox, settings.faviconViewBox, tile(ctx, swappedPage(page), symbol, settings.faviconViewBox, null)) }),
    ...Object.fromEntries(settings.faviconPngSizes.map((s, i) => [`favicon-${s}.png`, faviconPngs[i]])),
    "favicon.ico": await ctx.pngToIco(faviconPngs),
    "apple-touch-icon.png": fullBleed(ctx, page, symbol, settings.appleTouch.size, settings.appleTouch.content, texture),
    ...Object.fromEntries(settings.androidSizes.map((s) => [`icon-${s}.png`, png(ctx, svgDocument(s, s, tile(ctx, page, symbol, s, texture)), s)])),
    "maskable-512.png": fullBleed(ctx, page, symbol, settings.maskable.size, settings.maskable.content, texture),
    "site.webmanifest": `${JSON.stringify(
      {
        name: site.name,
        short_name: site.name,
        icons: [
          ...settings.androidSizes.map((s) => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })),
          { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        display: "standalone",
        background_color: ctx.toHex(ctx.color(page, "background").rgb),
        theme_color: ctx.toHex(ctx.color(page, "background").rgb),
      },
      null,
      2,
    )}\n`,
    "head.html": [
      `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />`,
      `<link rel="icon" href="/favicon.ico" sizes="32x32" />`,
      `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
      `<link rel="manifest" href="/site.webmanifest" />`,
      `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${ctx.toHex(ctx.color(ctx.theme.dark, "background").rgb)}" />`,
      `<meta name="theme-color" media="(prefers-color-scheme: light)" content="${ctx.toHex(ctx.color(ctx.theme.light, "background").rgb)}" />`,
      ``,
    ].join("\n"),
  }
  return files
}
