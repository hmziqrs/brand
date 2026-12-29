import { background, type Ctx, measure, png, pngAsync, wordmark } from "./parts.ts";
import { backdrop, type FadeStop, type SignedBackground } from "./signed.ts";

export const siteCovers = {
  x: { width: 1500, height: 500, wordmark: 0.5 },
  // why: Facebook may cut the 851 by 315 cover to 16:9 from the right, which only a centered name under a third of the width survives.
  facebook: { width: 1702, height: 630, wordmark: 0.31 },
} as const;

export type SiteCoverPlatform = keyof typeof siteCovers;

export type SiteCover = { name: string; platform: SiteCoverPlatform; background?: SignedBackground };

export const siteCoverFade: readonly FadeStop[] = [
  { at: 0, opacity: 0.86 },
  { at: 0.55, opacity: 0.66 },
  { at: 1, opacity: 0 },
];

const maxNameHeight = 0.312;

export function siteCoverSvg(ctx: Ctx, page: Record<string, string>, cover: SiteCover): string {
  const { width, height, wordmark: share } = siteCovers[cover.platform];
  const tallest = maxNameHeight * height;
  const widest = wordmark(ctx, page, cover.name, { size: tallest }).width;
  const size = tallest * Math.min(1, (share * width) / widest);
  const name = wordmark(ctx, page, cover.name, { size });
  const letterMiddle = measure(ctx, "x", { size, weight: 600 }).top / 2;
  const out = [background(ctx, page, width, height)];
  if (cover.background) {
    const fade = cover.background.fade ?? siteCoverFade;
    out.push(...backdrop(ctx, page, { ...cover.background, fade }, { width, height, from: "center" }));
  }
  out.push(name.svg((width - name.width) / 2, height / 2 - letterMiddle));
  return out.join("\n");
}

export function siteCover(ctx: Ctx, page: Record<string, string>, cover: SiteCover): Buffer {
  const { width, height } = siteCovers[cover.platform];
  return png(ctx, width, height, siteCoverSvg(ctx, page, cover));
}

export function siteCoverAsync(ctx: Ctx, page: Record<string, string>, cover: SiteCover): Promise<Buffer> {
  const { width, height } = siteCovers[cover.platform];
  return pngAsync(ctx, width, height, siteCoverSvg(ctx, page, cover));
}
