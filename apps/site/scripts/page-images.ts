import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { cpus } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { BrandExtension } from "@hmziqrs/brand-astro/integration";
import { color, readTheme, svgPaint } from "@hmziqrs/brand-core/color";
import {
  ogCardFor,
  ogPathFor,
  renderOgPngAsync,
  signedSiteFor,
  type OgCtx,
  type RenderedLike,
} from "@hmziqrs/brand-core/og";

const require = createRequire(import.meta.url);
const coreFile = (name: string) => require.resolve(`@hmziqrs/brand-core/${name}`);

const entities: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#34;": '"',
  "&#39;": "'",
};
const plain = (text: string | undefined) =>
  text?.replace(/&(?:amp|lt|gt|quot|#34|#39);/g, (found) => entities[found] ?? found);

const CACHE_DIR = fileURLToPath(new URL("../../../node_modules/.cache/hmziq-brand/og", import.meta.url));
const CACHE_VERSION = "og-v1-sharp-c9";

function hashDigest(parts: readonly (string | Uint8Array)[]): string {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part).update("\0");
  return hash.digest("hex");
}

interface SharpPipeline {
  removeAlpha(): SharpPipeline;
  png(options: { compressionLevel: number; effort: number }): SharpPipeline;
  toBuffer(): Promise<Buffer>;
}

type SharpFn = ((
  input: Uint8Array | Buffer,
  options?: { raw: { width: number; height: number; channels: 4 } },
) => SharpPipeline) & {
  versions?: { vips?: string };
};

function loadSharp(): SharpFn | undefined {
  try {
    return require("sharp") as SharpFn;
  } catch {
    return undefined;
  }
}

function encodeOpaquePng(sharp: SharpFn | undefined) {
  return (rendered: RenderedLike, width: number, height: number): Promise<Buffer> => {
    if (sharp && rendered.pixels) {
      return sharp(rendered.pixels, {
        raw: { width: rendered.width ?? width, height: rendered.height ?? height, channels: 4 },
      })
        .removeAlpha()
        .png({ compressionLevel: 9, effort: 8 })
        .toBuffer();
    }
    const bytes = rendered.asPng();
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return sharp ? sharp(buf).removeAlpha().png({ compressionLevel: 9, effort: 8 }).toBuffer() : Promise.resolve(buf);
  };
}

async function writeAtomic(target: string, bytes: Buffer): Promise<void> {
  const tmp = `${target}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await writeFile(tmp, bytes);
  await rename(tmp, target);
}

export function pageImages(): BrandExtension {
  return {
    name: "page-images",
    hooks: {
      "brand:build:done": async ({ site, dir, pages, logger }) => {
        if (!site) return;
        const resvgMod = require("@resvg/resvg-js") as typeof import("@resvg/resvg-js");
        const sharp = loadSharp();
        const fontFiles = [400, 500, 600].map((weight) => coreFile(`assets/fonts/onest-latin-${weight}-normal.ttf`));
        const themeCss = ["palette.css", "system.css"].map((name) => readFileSync(coreFile(name), "utf8")).join("\n");
        const theme = readTheme(themeCss).dark;
        const signed = signedSiteFor(site);
        const envSeed = hashDigest([
          CACHE_VERSION,
          themeCss,
          JSON.stringify(signed),
          sharp?.versions?.vips ?? "none",
          ...fontFiles.map((file) => readFileSync(file)),
        ]);
        const ctx: OgCtx = {
          Resvg: resvgMod.Resvg,
          renderAsync: resvgMod.renderAsync,
          encodePng: encodeOpaquePng(sharp),
          fontFiles,
          color,
          svgPaint,
        };
        const out = fileURLToPath(dir);
        const started = performance.now();
        await mkdir(CACHE_DIR, { recursive: true });
        const madeDirs = new Map<string, Promise<string | undefined>>();
        let drawn = 0;
        let cached = 0;
        let next = 0;
        const workers = Math.min(Math.max(1, Math.min(8, cpus().length)), pages.length);
        await Promise.all(
          Array.from({ length: workers }, async () => {
            while (next < pages.length) {
              const entry = pages[next++];
              if (!entry) break;
              const path = `/${entry.pathname}`;
              const image = ogPathFor(path);
              const file = join(out, image);
              const page = join(out, entry.pathname, "index.html");
              if (existsSync(file) || !existsSync(page)) continue;
              const html = await readFile(page, "utf8");
              if (!html.includes(`${site.url}${image}"`)) continue;
              const title = plain(/<title>([^<]*)<\/title>/.exec(html)?.[1]);
              const description = plain(/<meta name="description" content="([^"]*)"/.exec(html)?.[1]);
              const parent = dirname(file);
              let pending = madeDirs.get(parent);
              if (!pending) {
                pending = mkdir(parent, { recursive: true });
                madeDirs.set(parent, pending);
              }
              await pending;
              const card = ogCardFor({ title, description, path }, site);
              const key = hashDigest([envSeed, card.title, card.lede ?? "", card.path ?? ""]);
              const cachedFile = join(CACHE_DIR, `${key}.png`);
              if (existsSync(cachedFile)) {
                await copyFile(cachedFile, file);
                cached += 1;
                continue;
              }
              const bytes = await renderOgPngAsync(ctx, theme, signed, card);
              await Promise.all([writeFile(file, bytes), writeAtomic(cachedFile, bytes)]);
              drawn += 1;
            }
          }),
        );
        logger.info(
          `Prepared ${drawn + cached} social images (${drawn} drawn, ${cached} cached) in ${Math.round(performance.now() - started)} ms.`,
        );
      },
    },
  };
}
