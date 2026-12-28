import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
  values: { out, product },
} = parseArgs({ options: { out: { type: "string" }, product: { type: "string" } } });
if (!out) throw new Error("Pass --out <directory> for the rendered product folders");
const dir = resolve(import.meta.dir, "../../assets/supernsh");
const read = (file: string) => readFileSync(join(dir, file), "utf8");
const png = (url: string) => Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
const config: Config = JSON.parse(read("seeds.json"));
const seeds = Object.entries(config.seeds).filter(([name]) => product === undefined || name === product);
if (seeds.length === 0) throw new Error("Unknown product");
const font = readFileSync(resolve(dir, "../fonts/onest-latin-wght-normal.woff2"), "base64");
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  await page.evaluate(installContour, { vertex: read("contour.vert"), fragment: read("contour.frag") });
  for (const [name, seed] of seeds) {
    const logo = readFileSync(join(dir, name + ".svg"), "base64");
    const texture = {
      ...config.uniforms,
      [config.seedUniform]: seed,
      alpha: config.alpha,
      height: config.profile.res[1],
    };
    const images = await page.evaluate(renderSocialArt, { font, name, logo, texture, layout: config.layout });
    const folder = resolve(out, name);
    mkdirSync(folder, { recursive: true });
    for (const [file, url] of Object.entries(images)) writeFileSync(join(folder, file), png(url));
    const [width, height] = config.og.res;
    const og = await page.evaluate((paint) => window.paintContour(paint), { ...texture, width, height });
    await sharp(png(og)).extract(config.og.crop).png().toFile(join(folder, "og-background.png"));
  }
} finally {
  await browser.close();
}
