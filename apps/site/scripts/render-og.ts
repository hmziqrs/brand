import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { color, readTheme, svgPaint } from "../../../packages/brand-core/src/color.ts";
import type { Ctx } from "../../../assets/social/source/parts.ts";
import { settings, sizes } from "../../../assets/social/source/settings.ts";
import { signedCard, type SignedCard } from "../../../assets/social/source/signed.ts";
import { ogPages } from "../src/lib/og-pages.ts";
import config from "../src/site.ts";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const publicDir = process.argv[2] ?? fileURLToPath(new URL("../public", import.meta.url));
const page = readTheme(
  ["palette.css", "system.css"].map((file) => readFileSync(join(root, "packages/brand-core", file), "utf8")).join("\n"),
).dark;
const ctx: Ctx = {
  Resvg,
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

for (const { path, file, title, lede } of ogPages) {
  const out = join(publicDir, file);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(
    out,
    signedCard(ctx, page, {
      ...sizes.blogOg,
      site,
      title,
      lede,
      path: path === "/" ? "" : path.replace(/\/$/, ""),
      rings: title,
    }),
  );
  console.log(file);
}
