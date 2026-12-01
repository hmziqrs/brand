// The logos target (assets.md phases 2–3), one exports folder per site in
// the roster: the tile, wordmark and lockup SVGs, the PNG sizes the plan
// lists, and the site's full icon pack. Dark is the brand's default — the
// same page context the social cards render on — and every mark, wordmark
// and color comes from `logo.ts`'s defaults and theme.css through the
// engine, never copied in.
import { family } from "../../../packages/brand-core/src/family.ts"

import { packFiles, type FullCtx } from "./pack.ts"
import { loadIngotTexture, png, svgDocument, tile, wordmark, type IngotTexture } from "./parts.ts"
import { settings } from "./settings.ts"

export { settings }

function tileSvg(ctx: FullCtx, page: Record<string, string>, symbol: string, texture: IngotTexture | null): string {
  return svgDocument(settings.tileViewBox, settings.tileViewBox, tile(ctx, page, symbol, settings.tileViewBox, texture))
}

function wordmarkSvg(ctx: FullCtx, page: Record<string, string>, name: string): string {
  const run = wordmark(ctx, page, name, settings.wordmarkViewBox)
  return svgDocument(run.ink.width, run.ink.bottom - run.ink.top, run.svg(0, -run.ink.top))
}

function lockupSvg(ctx: FullCtx, page: Record<string, string>, name: string, symbol: string, texture: IngotTexture | null): string {
  const { tileSize, wordmarkSize, gap } = settings.lockup
  const run = wordmark(ctx, page, name, wordmarkSize)
  const width = tileSize + gap + run.ink.width
  const height = Math.max(tileSize, run.ink.bottom - run.ink.top)
  const wordmarkY = height / 2 - (run.ink.top + run.ink.bottom) / 2
  const body = [
    `<g transform="translate(0 ${((height - tileSize) / 2).toFixed(2)})">${tile(ctx, page, symbol, tileSize, texture)}</g>`,
    run.svg(tileSize + gap, wordmarkY),
  ].join("\n")
  return svgDocument(width, height, body)
}

export async function render(ctx: FullCtx): Promise<Record<string, Buffer | string>> {
  const page = ctx.theme.dark
  const files: Record<string, Buffer | string> = {}

  for (const site of family) {
    const folder = `${site.id}/`
    const texture = site.material ? await loadIngotTexture(site.material) : null
    files[`${folder}tile.svg`] = tileSvg(ctx, page, site.symbol, texture)
    files[`${folder}wordmark.svg`] = wordmarkSvg(ctx, page, site.name)
    files[`${folder}lockup.svg`] = lockupSvg(ctx, page, site.name, site.symbol, texture)
    for (const size of settings.markSizes) {
      files[`${folder}mark-${size}.png`] = png(ctx, svgDocument(size, size, tile(ctx, page, site.symbol, size, texture)), size)
    }
    for (const wide of settings.wideSizes) {
      files[`${folder}wordmark-${wide}.png`] = png(ctx, wordmarkSvg(ctx, page, site.name), wide)
      files[`${folder}lockup-${wide}.png`] = png(ctx, lockupSvg(ctx, page, site.name, site.symbol, texture), wide)
    }
    for (const [name, content] of Object.entries(await packFiles(ctx, site))) {
      files[folder + name] = content
    }
  }
  return files
}
