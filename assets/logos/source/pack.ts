import { resolve, type toHex } from "../../../packages/brand-core/src/color.ts";
import { hmziqMaterial as materialForSymbol } from "../../../packages/brand-core/src/presets/hmziq.ts";
import { logoDefaults } from "../../../packages/brand-core/src/logo.ts";

import {
  iconTile,
  ingotBackdrop,
  loadIngotTexture,
  lookPaint,
  parseSvgArtwork,
  png,
  svgDocument,
  symbolAndSquare,
  tile,
  type Ctx,
  type IconArtwork,
  type IconSpec,
  type IngotTexture,
} from "./parts.ts";
import { settings } from "./settings.ts";

type Theme = { dark: Record<string, string>; light: Record<string, string> };

export type FullCtx = Ctx & {
  theme: Theme;
  toHex: typeof toHex;
  pngToIco: (pngs: Buffer[]) => Promise<Buffer>;
  fontFiles: string[];
};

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
];

function fullBleed(
  ctx: FullCtx,
  page: Record<string, string>,
  symbol: string,
  { size, content }: { size: number; content: number },
  texture: IngotTexture | null,
): Promise<Buffer> {
  const probe = symbolAndSquare(ctx, page, symbol, 100, texture ? "#fafafa" : undefined);
  const scale = (content * size) / Math.max(probe.ink.width, probe.ink.bottom - probe.ink.top);
  const x = size / 2 - (probe.ink.width * scale) / 2;
  const y = size / 2 - ((probe.ink.top + probe.ink.bottom) / 2) * scale;
  const bg = texture
    ? ingotBackdrop(size, 0, texture, true)
    : `<rect x="0" y="0" width="${size}" height="${size}" ${lookPaint(ctx, page, logoDefaults.tile)}/>`;
  const svg = svgDocument(
    size,
    size,
    [
      bg,
      `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(4)})">${probe.svg(0, 0)}</g>`,
    ].join("\n"),
  );
  return png(ctx, svg, size);
}

export function swappedPage(dark: Record<string, string>): Record<string, string> {
  return { ...dark, "--background": resolve(dark, "foreground"), "--foreground": resolve(dark, "background") };
}

type PackSite = {
  name: string;
  symbol?: string;
  material?: string | null;
  icon?: IconSpec;
};

type IconRenderOpts = {
  artwork: IconArtwork;
  bg: string;
  fg: string;
  scale: number;
  texture: IngotTexture | null;
};

function iconRenderOpts(
  ctx: FullCtx,
  page: Record<string, string>,
  icon: IconSpec,
  texture: IngotTexture | null,
): IconRenderOpts {
  return {
    artwork: parseSvgArtwork(icon.svg),
    bg: icon.bg ?? ctx.toHex(ctx.color(page, logoDefaults.tile).rgb),
    fg: icon.fg ?? (texture ? "#fafafa" : ctx.toHex(ctx.color(page, logoDefaults.symbol).rgb)),
    scale: icon.scale ?? 0.72,
    texture,
  };
}

export async function packFiles(ctx: FullCtx, site: PackSite): Promise<Record<string, Buffer | string>> {
  const page = ctx.theme.dark;
  const symbol = site.symbol;
  if (!symbol && !site.icon) throw new Error("packFiles: provide either symbol or icon");
  const material = site.material === undefined && symbol ? materialForSymbol(symbol) : (site.material ?? null);
  const texture = material ? await loadIngotTexture(material) : null;
  const iconOpts = site.icon ? iconRenderOpts(ctx, page, site.icon, texture) : null;
  const skipLight = Boolean(material ?? site.icon?.bg);
  const manifestBg = site.icon?.bg ?? ctx.toHex(ctx.color(page, "background").rgb);

  const renderTileSvg = (size: number, targetPage = page, targetTexture = texture): string => {
    if (iconOpts)
      return svgDocument(size, size, iconTile(iconOpts.artwork, size, { ...iconOpts, texture: targetTexture }));
    return svgDocument(size, size, tile(ctx, targetPage, symbol ?? "", size, targetTexture));
  };
  const renderFullBleed = ({ size, content }: { size: number; content: number }): Promise<Buffer> => {
    if (iconOpts) {
      const scale = site.icon?.scale ?? content;
      return png(ctx, svgDocument(size, size, iconTile(iconOpts.artwork, size, { ...iconOpts, scale, rx: 0 })), size);
    }
    return fullBleed(ctx, page, symbol ?? "", { size, content }, texture);
  };

  const [faviconPngs, androidEntries, appleTouchPng, maskablePng] = await Promise.all([
    Promise.all(settings.faviconPngSizes.map((s) => png(ctx, renderTileSvg(s), s))),
    Promise.all(
      settings.androidSizes.map(async (s) => [`icon-${s}.png`, await png(ctx, renderTileSvg(s), s)] as const),
    ),
    renderFullBleed(settings.appleTouch),
    renderFullBleed(settings.maskable),
  ]);
  const files: Record<string, Buffer | string> = {
    "favicon.svg": renderTileSvg(settings.faviconViewBox),
    ...(skipLight ? {} : { "favicon-light.svg": renderTileSvg(settings.faviconViewBox, swappedPage(page), null) }),
    ...Object.fromEntries(settings.faviconPngSizes.map((s, i) => [`favicon-${s}.png`, faviconPngs[i]])),
    "favicon.ico": await ctx.pngToIco(faviconPngs),
    "apple-touch-icon.png": appleTouchPng,
    ...Object.fromEntries(androidEntries),
    "maskable-512.png": maskablePng,
    "site.webmanifest": `${JSON.stringify(
      {
        name: site.name,
        short_name: site.name,
        icons: [
          ...settings.androidSizes.map((s) => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })),
          { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        display: "standalone",
        background_color: manifestBg,
        theme_color: manifestBg,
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
  };
  return files;
}
