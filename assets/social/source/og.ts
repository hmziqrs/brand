import { hmziqSites as family } from "../../../packages/brand-core/src/presets/hmziq.ts";
import { background, type Ctx, mark, measure, png, text, wrap, wordmark } from "./parts.ts";
import { settings, sizes } from "./settings.ts";
import { signedCard } from "./signed.ts";

type RenderCtx = Ctx & { theme: { dark: Record<string, string> } };

function cardContent(id: string) {
  const site = family.find((s) => s.id === id);
  if (!site) throw new Error(`Site ${id} is missing.`);
  return { symbol: site.symbol, name: site.name, host: new URL(site.href).host, headline: settings.headlines[id] };
}

type CardScale = {
  width: number;
  height: number;
  pad: number;
  markSize: number;
  headlineSize: number;
  nameSize: number;
  urlSize: number;
};

function siteCard(ctx: RenderCtx, scale: CardScale, id: string): Buffer {
  const page = ctx.theme.dark;
  const { width: W, height: H, pad, markSize, headlineSize, nameSize, urlSize } = scale;
  const { symbol, name, host, headline } = cardContent(id);

  const gap = Math.round(pad * 0.5);
  const bandTop = pad + markSize + gap;
  const bandBottom = H - pad - Math.round(nameSize * 0.75) - gap;
  const opts = (size: number) => ({ size, weight: 500, tracking: -0.03 }) as const;

  let size = headlineSize;
  const copy = headline ?? "";
  let lines = wrap(ctx, copy, opts(size), W - 2 * pad);
  const inkHeight = (ls: string[], s: number) => {
    const inks = ls.map((line) => measure(ctx, line, opts(s)));
    return (ls.length - 1) * s * 1.12 + (inks[0]?.top ?? 0) * -1 + (inks.at(-1)?.bottom ?? 0);
  };
  while (inkHeight(lines, size) > bandBottom - bandTop && size > headlineSize * 0.6) {
    size *= 0.94;
    lines = wrap(ctx, copy, opts(size), W - 2 * pad);
  }
  const lineHeight = size * 1.12;
  const inks = lines.map((line) => measure(ctx, line, opts(size)));

  const inkTop = inks[0]?.top ?? 0;
  const inkBottom = (lines.length - 1) * lineHeight + (inks.at(-1)?.bottom ?? 0);
  const firstBaseline = (bandTop + bandBottom) / 2 - (inkTop + inkBottom) / 2;

  const site2 = wordmark(ctx, page, name, { size: nameSize });
  const body = [
    background(ctx, page, W, H),
    `<g transform="translate(${pad} ${pad})">${mark(ctx, page, symbol, markSize)}</g>`,
    ...lines.map((line, i) =>
      text(
        ctx,
        line,
        { x: pad, y: firstBaseline + i * lineHeight },
        opts(size),
        ctx.svgPaint(ctx.color(page, "foreground")),
      ),
    ),
    site2.svg(pad, H - pad - site2.bottom),
    `<text x="${W - pad}" y="${H - pad}" text-anchor="end" font-family="Onest" font-size="${urlSize}" ${ctx.svgPaint(ctx.color(page, "muted-foreground"))}>${host}</text>`,
  ];
  return png(ctx, W, H, body.join("\n"));
}

export function render(ctx: RenderCtx): Record<string, Buffer> {
  const ogScale: CardScale = { ...sizes.og, pad: 88, markSize: 112, headlineSize: 78, nameSize: 46, urlSize: 26 };
  const xScale: CardScale = { ...sizes.xCard, pad: 88, markSize: 112, headlineSize: 78, nameSize: 46, urlSize: 26 };
  const githubScale: CardScale = {
    ...sizes.githubPreview,
    pad: 80,
    markSize: 96,
    headlineSize: 62,
    nameSize: 40,
    urlSize: 24,
  };

  const files: Record<string, Buffer> = {};
  for (const site of family) {
    files[`sites/${site.id}/og-${sizes.og.width}x${sizes.og.height}.png`] = siteCard(ctx, ogScale, site.id);
    files[`sites/${site.id}/x-${sizes.xCard.width}x${sizes.xCard.height}.png`] = siteCard(ctx, xScale, site.id);
  }
  for (const repo of settings.github.filter((r) => r.repo)) {
    const key = `github/${repo.id}-${sizes.githubPreview.width}x${sizes.githubPreview.height}.png`;
    files[key] =
      repo.kind === "signed"
        ? signedCard(ctx, ctx.theme.dark, {
            ...sizes.githubPreview,
            site: { name: "hmziq", byline: "brand", symbol: "Hq", host: "brand.hmziq.rs" },
            title: "Brand kit",
            lede: "One look for every hmziq site and app.",
            path: "",
            rings: "Brand kit",
          })
        : siteCard(ctx, githubScale, repo.id);
  }
  return files;
}
