import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { afterAll, describe, expect, test } from "bun:test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { ogExportCards } from "../../../assets/social/source/og.ts";
import type { Ctx } from "../../../assets/social/source/parts.ts";
import { settings } from "../../../assets/social/source/settings.ts";
import { signedCard, type SignedCard } from "../../../assets/social/source/signed.ts";
import { color, readTheme, svgPaint } from "../../../packages/brand-core/src/color.ts";
import { COVER_SIZES, renderCoverPng, type CoverPlatform } from "../../../packages/brand-core/src/og.ts";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const read = (path: string) => readFileSync(join(root, path));
const files = (pattern: string) => [...new Bun.Glob(pattern).scanSync({ cwd: root })].sort();
const theme = readTheme(
  ["palette.css", "system.css"].map((file) => read(`packages/brand-core/${file}`).toString("utf8")).join("\n"),
).dark;
const ctx: Ctx = { Resvg, fontFiles: settings.fonts.map((name) => join(root, "assets/fonts", name)), color, svgPaint };

function mismatch(committed: Buffer, drawn: Buffer): number {
  const a = PNG.sync.read(committed);
  const b = PNG.sync.read(drawn);
  if (a.width !== b.width || a.height !== b.height) return 1;
  return pixelmatch(a.data, b.data, undefined, a.width, a.height, { threshold: 0.1 }) / (a.width * a.height);
}

describe("social images come from the current template", () => {
  const cards = ogExportCards();

  test("every committed site and GitHub export has a card", () => {
    expect(files("assets/social/exports/{sites,github}/**/*.png")).toEqual(
      Object.keys(cards)
        .map((file) => `assets/social/exports/${file}`)
        .sort(),
    );
  });

  test.each(Object.entries(cards))("%s is drawn by signedCard", (file, card) => {
    expect(mismatch(read(`assets/social/exports/${file}`), signedCard(ctx, theme, card))).toBeLessThan(0.001);
  });

  test("every committed image of the brand site is drawn by signedCard", () => {
    const out = mkdtempSync(join(tmpdir(), "brand-site-og-"));
    try {
      const run = spawnSync("bun", [join(root, "apps/site/scripts/render-og.ts"), out], { cwd: root });
      expect(run.status, run.stderr.toString()).toBe(0);
      const committed = [...files("apps/site/public/og.png"), ...files("apps/site/public/og/**/*.png")];
      expect(committed.length).toBeGreaterThan(0);
      for (const file of committed) {
        const drawn = readFileSync(join(out, file.replace("apps/site/public/", "")));
        expect(mismatch(read(file), drawn), file).toBeLessThan(0.001);
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 30_000);
});

describe("the logo and background options", () => {
  const card: SignedCard = {
    width: 1200,
    height: 630,
    site: { name: "Kestrel", symbol: "Ke", host: "kestrel.test" },
    title: "Small tools",
  };
  const logo =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect x="100" y="50" width="200" height="400" fill="#ff0000"/></svg>';

  test("puts the ink of an SVG logo against the padding, with no tile", () => {
    const { data, width, height } = PNG.sync.read(signedCard(ctx, theme, { ...card, logo, logoSize: 80 }));
    const red: [number, number][] = [];
    const light: number[] = [];
    for (let y = height / 2; y < height; y++)
      for (let x = width / 2; x < width; x++) {
        const i = (y * width + x) * 4;
        if ((data[i] ?? 0) > 200 && (data[i + 1] ?? 0) < 60) red.push([x, y]);
        if ((data[i + 1] ?? 0) > 200) light.push(i);
      }
    const xs = red.map(([x]) => x);
    const ys = red.map(([, y]) => y);
    expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]).toEqual([1116, 1155, 506, 585]);
    expect(light).toEqual([]);
  });

  test("fades the background from the left, and an empty fade leaves it alone", () => {
    const white = new Resvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#fff"/></svg>',
    )
      .render()
      .asPng();
    const redAt = (fade?: { at: number; opacity: number }[]) => {
      const { data } = PNG.sync.read(
        signedCard(ctx, theme, { ...card, background: { data: white, mime: "image/png", fade } }),
      );
      return [2, 1197].map((x) => data[(5 * 1200 + x) * 4] ?? 0);
    };
    const [left = 0, right = 0] = redAt();
    expect(left).toBeLessThan(220);
    expect(right).toBe(255);
    expect(redAt([])).toEqual([255, 255]);
  });
});

function inkBox(png: Buffer): { left: number; right: number; top: number; bottom: number } {
  const { data, width, height } = PNG.sync.read(png);
  const box = { left: width, right: 0, top: height, bottom: 0 };
  for (let i = 0; i < data.length; i += 4) {
    if (Math.max(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0) < 120) continue;
    const x = (i / 4) % width;
    const y = Math.floor(i / 4 / width);
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  }
  return box;
}

describe("profile covers", () => {
  const site = { name: "supernsh" };
  const draw = (platform: CoverPlatform, name = "supernsh") => renderCoverPng(ctx, theme, { name }, { platform });

  test.each(["x", "facebook"] as const)("%s has its upload size and a centered name", (platform) => {
    const png = draw(platform);
    const { width, height } = PNG.sync.read(png);
    expect({ width, height }).toEqual(COVER_SIZES[platform]);
    const { left, right } = inkBox(png);
    expect(Math.abs(left + right + 1 - width)).toBeLessThanOrEqual(3);
  });

  test.each(["Hq", "supernsh", "a much longer site name"])(
    "the Facebook name %s survives a 16:9 crop from either side and clears the profile picture",
    (name) => {
      const { width, height } = COVER_SIZES.facebook;
      const { left, right, top, bottom } = inkBox(draw("facebook", name));
      const crop = (height * 16) / 9;
      expect(right).toBeLessThan(crop);
      expect(left).toBeGreaterThan(width - crop);
      expect(top).toBeGreaterThan(height * 0.08);
      expect(bottom).toBeLessThan(height * 0.68);
    },
  );

  test("prefers the wordmark over the site name", () => {
    const options = { platform: "x" } as const;
    expect(renderCoverPng(ctx, theme, { name: "SuperNSH", wordmark: "supernsh" }, options)).toEqual(draw("x"));
  });

  test("fades the background from the center to the edges", () => {
    const white = new Resvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="500"><rect width="1500" height="500" fill="#fff"/></svg>',
    )
      .render()
      .asPng();
    const png = renderCoverPng(ctx, theme, site, { platform: "x", background: { data: white, mime: "image/png" } });
    const { data } = PNG.sync.read(png);
    const redAt = (x: number, y: number) => data[(y * 1500 + x) * 4] ?? 0;
    expect(redAt(750, 100)).toBeLessThan(120);
    expect(redAt(4, 4)).toBe(255);
    expect(redAt(1495, 495)).toBe(255);
  });
});

describe("a new project draws its own social image", () => {
  const work = mkdtempSync(join(tmpdir(), "brand-new-project-"));
  afterAll(() => rmSync(work, { recursive: true, force: true }));

  test("the starters ship no static og.png", () => {
    expect(files("boilerplates/*/{public,static}/**/og*.png")).toEqual([]);
  });

  test.each([
    ["astro", "src/site.ts", "public"],
    ["svelte", "src/lib/site.ts", "static"],
  ])(
    "%s: the config behind the card names the project",
    (kind, config, assets) => {
      const dest = join(work, kind);
      const script = join(root, "scripts/generator/new-project.ts");
      const run = spawnSync("bun", [script, kind, dest, "--no-install", "--name", "Kestrel"], { cwd: root });
      expect(run.status, run.stderr.toString()).toBe(0);
      expect(existsSync(join(dest, assets, "og.png"))).toBe(false);
      const source = readFileSync(join(dest, config), "utf8");
      expect(source).toContain('name: "Kestrel"');
      expect(source).toContain('description: "The Kestrel website."');
      expect(source).toContain('alt: "Kestrel"');
      expect(source).not.toContain("starter");
      expect(source).not.toMatch(/^ {2}maker:/m);
    },
    60_000,
  );
});
