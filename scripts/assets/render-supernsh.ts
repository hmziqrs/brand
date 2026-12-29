import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import sharp, { type Region } from "sharp";
import { installContour, type ContourPaint } from "./contour-webgl.ts";
import { renderSocialArt, type Layout } from "./social-art.ts";

type Config = {
  seeds: Record<string, number>;
  seedUniform: "time";
  uniforms: Pick<ContourPaint, "scale" | "base" | "hot" | "pointer">;
  alpha: boolean;
  profile: { res: [number, number] };
  og: { res: [number, number]; crop: Region };
  layout: Layout;
};

const {
  values: { out, product, force },
} = parseArgs({
  options: { out: { type: "string" }, product: { type: "string" }, force: { type: "boolean", default: false } },
});
if (!out) throw new Error("Pass --out <directory> for the rendered product folders");
const dir = resolve(import.meta.dir, "../../assets/supernsh");
const read = (file: string) => readFileSync(join(dir, file), "utf8");
const decodePng = (url: string) => Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
const vertex = read("contour.vert");
const fragment = read("contour.frag");
const seedsRaw = read("seeds.json");
const config: Config = JSON.parse(seedsRaw);
const seeds = Object.entries(config.seeds).filter(([name]) => product === undefined || name === product);
if (seeds.length === 0) throw new Error("Unknown product");
const fontBytes = readFileSync(resolve(dir, "../fonts/onest-latin-wght-normal.woff2"));
const font = fontBytes.toString("base64");

const OUTPUT_FILES = ["avatar.png", "twitter-cover.png", "facebook-cover.png", "og-background.png"] as const;

function productDigest(name: string, logoBytes: Buffer): string {
  return createHash("sha256")
    .update(vertex)
    .update("\0")
    .update(fragment)
    .update("\0")
    .update(seedsRaw)
    .update("\0")
    .update(fontBytes)
    .update("\0")
    .update(name)
    .update("\0")
    .update(logoBytes)
    .digest("hex");
}

const pending = seeds
  .map(([name, seed]) => {
    const logoBytes = readFileSync(join(dir, `${name}.svg`));
    const folder = resolve(out, name);
    const digest = productDigest(name, logoBytes);
    const stampPath = join(folder, ".render-digest");
    const upToDate =
      !force &&
      existsSync(stampPath) &&
      readFileSync(stampPath, "utf8").trim() === digest &&
      OUTPUT_FILES.every((file) => existsSync(join(folder, file)));
    return { name, seed, logoBytes, folder, digest, stampPath, upToDate };
  })
  .filter((item) => !item.upToDate);

if (pending.length === 0) {
  console.log("All supernsh renders are up to date.");
  process.exit(0);
}

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  await page.evaluate(installContour, { vertex, fragment });
  let sentFont = false;
  for (const { name, seed, logoBytes, folder, digest, stampPath } of pending) {
    const logo = logoBytes.toString("base64");
    const texture = {
      ...config.uniforms,
      [config.seedUniform]: seed,
      alpha: config.alpha,
      height: config.profile.res[1],
    };
    const images = await page.evaluate(renderSocialArt, {
      font: sentFont ? undefined : font,
      name,
      logo,
      texture,
      layout: config.layout,
    });
    sentFont = true;
    mkdirSync(folder, { recursive: true });
    const [ogWidth, ogFullHeight] = config.og.res;
    const ogYOffset = ogFullHeight - config.og.crop.top - config.og.crop.height;
    const og = await page.evaluate((paint) => window.paintContour(paint), {
      ...texture,
      width: config.og.crop.width ?? ogWidth,
      height: config.og.crop.height,
      fullHeight: ogFullHeight,
      yOffset: ogYOffset,
    });
    await Promise.all([
      ...Object.entries(images).map(async ([file, url]) => {
        const compressed = await sharp(decodePng(url))
          .removeAlpha()
          .png({ compressionLevel: 9, effort: 10 })
          .toBuffer();
        writeFileSync(join(folder, file), compressed);
      }),
      sharp(decodePng(og))
        .removeAlpha()
        .png({ compressionLevel: 9, effort: 10 })
        .toFile(join(folder, "og-background.png")),
    ]);
    writeFileSync(stampPath, `${digest}\n`);
  }
} finally {
  await browser.close();
}
