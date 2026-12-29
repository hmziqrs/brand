import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { cpus } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { BrandExtension } from "@hmziqrs/brand-astro/integration";
import { color, readTheme, svgPaint } from "@hmziqrs/brand-core/color";
import { ogCardFor, ogPathFor, renderOgPng, type OgCtx } from "@hmziqrs/brand-core/og";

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

export function pageImages(): BrandExtension {
  return {
    name: "page-images",
    hooks: {
      "brand:build:done": async ({ site, dir, pages, logger }) => {
        if (!site) return;
        const { Resvg } = require("@resvg/resvg-js") as typeof import("@resvg/resvg-js");
        const ctx: OgCtx = {
          Resvg,
          fontFiles: [400, 500, 600].map((weight) => coreFile(`assets/fonts/onest-latin-${weight}-normal.ttf`)),
          color,
          svgPaint,
        };
        const theme = readTheme(
          ["palette.css", "system.css"].map((name) => readFileSync(coreFile(name), "utf8")).join("\n"),
        ).dark;
        const out = fileURLToPath(dir);
        const started = performance.now();
        const madeDirs = new Map<string, Promise<string | undefined>>();
        let drawn = 0;
        let next = 0;
        const workers = Math.min(Math.max(1, Math.min(4, cpus().length)), pages.length);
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
              await writeFile(file, renderOgPng(ctx, theme, site, ogCardFor({ title, description, path }, site)));
              drawn += 1;
            }
          }),
        );
        logger.info(`Drew ${drawn} social images in ${Math.round(performance.now() - started)} ms.`);
      },
    },
  };
}
