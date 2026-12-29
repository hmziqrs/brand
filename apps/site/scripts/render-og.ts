import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg, renderAsync } from "@resvg/resvg-js";
import sharp from "sharp";
import { color, readTheme, svgPaint } from "../../../packages/brand-core/src/color.ts";
import type { Ctx, RenderedLike } from "../../../assets/social/source/parts.ts";
import { settings, sizes } from "../../../assets/social/source/settings.ts";
import { signedCardAsync, type SignedCard } from "../../../assets/social/source/signed.ts";
import { ogPages } from "../src/lib/og-pages.ts";
import config from "../src/site.ts";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const publicDir = process.argv[2] ?? fileURLToPath(new URL("../public", import.meta.url));
const page = readTheme(
  ["palette.css", "system.css"].map((file) => readFileSync(join(root, "packages/brand-core", file), "utf8")).join("\n"),
).dark;

async function encodePng(rendered: RenderedLike, width: number, height: number): Promise<Buffer> {
  if (rendered.pixels) {
    return sharp(rendered.pixels, {
      raw: { width: rendered.width ?? width, height: rendered.height ?? height, channels: 4 },
    })
      .removeAlpha()
      .png({ compressionLevel: 9, effort: 10 })
      .toBuffer();
  }
  return sharp(rendered.asPng()).removeAlpha().png({ compressionLevel: 9, effort: 10 }).toBuffer();
}

const ctx: Ctx = {
  Resvg,
  renderAsync,
  encodePng,
  fontFiles: settings.fonts.map((name) => join(root, "assets/fonts", name)),
  color,
  svgPaint,
};
const site: SignedCard["site"] = {
  name: config.wordmark,
  byline: config.maker,
  symbol: "Hq",
  host: new URL(config.url).host,
};

await Promise.all(
  ogPages.map(async ({ path, file, title, lede }) => {
    const out = join(publicDir, file);
    mkdirSync(dirname(out), { recursive: true });
    const bytes = await signedCardAsync(ctx, page, {
      ...sizes.blogOg,
      site,
      title,
      lede,
      path: path === "/" ? "" : path.replace(/\/$/, ""),
      rings: title,
    });
    writeFileSync(out, bytes);
    console.log(file);
  }),
);
