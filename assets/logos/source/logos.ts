import { hmziqSites as family } from "../../../packages/brand-core/src/presets/hmziq.ts";

import { packFiles, type FullCtx } from "./pack.ts";
import { loadIngotTexture, png, svgDocument, tile, wordmark, type IngotTexture } from "./parts.ts";
import { settings } from "./settings.ts";

export { settings };

function tileSvg(ctx: FullCtx, page: Record<string, string>, symbol: string, texture: IngotTexture | null): string {
  return svgDocument(
    settings.tileViewBox,
    settings.tileViewBox,
    tile(ctx, page, symbol, settings.tileViewBox, texture),
  );
}

function wordmarkSvg(ctx: FullCtx, page: Record<string, string>, name: string): string {
  const run = wordmark(ctx, page, name, settings.wordmarkViewBox);
  return svgDocument(run.ink.width, run.ink.bottom - run.ink.top, run.svg(0, -run.ink.top));
}

function lockupSvg(
  ctx: FullCtx,
  page: Record<string, string>,
  name: string,
  symbol: string,
  texture: IngotTexture | null,
): string {
  const { tileSize, wordmarkSize, gap } = settings.lockup;
  const run = wordmark(ctx, page, name, wordmarkSize);
  const width = tileSize + gap + run.ink.width;
  const height = Math.max(tileSize, run.ink.bottom - run.ink.top);
  const wordmarkY = height / 2 - (run.ink.top + run.ink.bottom) / 2;
  const tileOffsetY = (height - tileSize) / 2;
  const tileBody = tile(ctx, page, symbol, tileSize, texture);
  const positionedTile =
    Math.abs(tileOffsetY) < 0.005 ? tileBody : `<g transform="translate(0 ${tileOffsetY.toFixed(2)})">${tileBody}</g>`;
  return svgDocument(width, height, [positionedTile, run.svg(tileSize + gap, wordmarkY)].join("\n"));
}

export async function render(ctx: FullCtx): Promise<Record<string, Buffer | string>> {
  const site = family.find((s) => s.id === "hmziq");
  if (!site) throw new Error("logos: hmziq is missing from hmziqSites");
  const page = ctx.theme.dark;
  const folder = `${site.id}/`;
  const texture = site.material ? await loadIngotTexture(site.material) : null;
  const wordmarkDark = wordmarkSvg(ctx, page, site.name);
  const [pack, markPng, wordmarkPng] = await Promise.all([
    packFiles(ctx, site),
    png(ctx, svgDocument(1024, 1024, tile(ctx, page, site.symbol, 1024, texture)), 1024),
    png(ctx, wordmarkDark, 1024),
  ]);
  const files: Record<string, Buffer | string> = {
    [`${folder}tile.svg`]: tileSvg(ctx, page, site.symbol, texture),
    [`${folder}wordmark.svg`]: wordmarkDark,
    [`${folder}lockup.svg`]: lockupSvg(ctx, page, site.name, site.symbol, texture),
    [`${folder}lockup-light.svg`]: lockupSvg(ctx, ctx.theme.light, site.name, site.symbol, texture),
    [`${folder}mark-1024.png`]: markPng,
    [`${folder}wordmark-1024.png`]: wordmarkPng,
  };
  for (const [name, content] of Object.entries(pack)) {
    files[folder + name] = content;
  }
  return files;
}
