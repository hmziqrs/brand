import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import * as socialBanners from "../../assets/social/source/banners.ts";
import * as socialOg from "../../assets/social/source/og.ts";
import * as socialPostCover from "../../assets/social/source/post-cover.ts";
import * as socialThumbnail from "../../assets/social/source/thumbnail.ts";
import { hmziqMaterial } from "../../packages/brand-core/src/presets/hmziq.ts";
import { settings as socialSettings } from "../../assets/social/source/settings.ts";
import { render as logosRender } from "../../assets/logos/source/logos.ts";
import { settings as logosSettings } from "../../assets/logos/source/settings.ts";

export const root = fileURLToPath(new URL("../..", import.meta.url));

type Color = { rgb: [number, number, number]; alpha: number };
type OutlinePath = {
  toPathData(decimalPlaces: number): string;
  getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
};
type OutlineFont = {
  getPath(
    text: string,
    x: number,
    y: number,
    size: number,
    options: { kerning: boolean; letterSpacing: number },
  ): OutlinePath;
};
type Theme = {
  dark: Record<string, string>;
  light: Record<string, string>;
  glass: Record<string, string>;
  bands: Record<string, Record<string, string>>;
};
type RenderResult = Record<string, Buffer | string>;
type Settings = { fonts: string[] };
type TargetSettings = Settings & Record<string, unknown>;
type ResvgLike = {
  getBBox(): { x: number; y: number; width: number; height: number } | undefined;
  render(): { asPng(): Buffer };
};
export type RenderCtx = {
  theme: Theme;
  color: (tokens: Record<string, string>, name: string) => Color;
  inBand: (theme: Theme, mode: "dark" | "light", band: string) => Record<string, string>;
  svgPaint: (c: Color, as?: "fill" | "stroke") => string;
  toHex: (rgb: [number, number, number]) => string;
  Resvg: new (svg: string, options: unknown) => ResvgLike;
  outlineFont: OutlineFont;
  outlineFonts: Record<string, OutlineFont>;
  pngToIco: (pngs: Buffer[]) => Promise<Buffer>;
  fontFiles: string[];
};
export type Target = {
  id: string;
  dir: string;
  source: string;
  settings: TargetSettings;
  render: (ctx: RenderCtx) => RenderResult | Promise<RenderResult>;
};
type FileEntry = { path: string; sha256: string; bytes: number; width?: number; height?: number };
type Input = { path: string; sha256: string };
type PublicCopy = { id: string; from: string; to: string; files: string[] };

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

const sharedBaseInputs: string[] = [
  "packages/brand-core/system.css",
  "packages/brand-core/palette.css",
  "packages/brand-core/src/color.ts",
  "packages/brand-core/src/presets/hmziq.ts",
  "packages/brand-core/src/logo.ts",
  "packages/brand-core/src/icon-pack.ts",
  "scripts/assets/assets-lib.ts",
  "scripts/assets/render-assets.ts",
];
const socialExtraInputs: string[] = [
  "packages/brand-core/theme.css",
  "packages/brand-core/rings.css",
  "packages/brand-core/src/motion/rings.ts",
  "packages/brand-core/src/motion/ring-shapes.ts",
];
const logosExtraInputs: string[] = [
  "packages/brand-textures/shader-textures/copper-sweep-480.webp",
  "packages/brand-textures/shader-textures/brushed-alloy-480.webp",
  "packages/brand-textures/shader-textures/oxide-bloom-480.webp",
  "packages/brand-textures/shader-textures/carbon-twill-480.webp",
];
const staticFontExts = /\.(ttf|otf)$/;

export const targets: Target[] = [
  {
    id: "social",
    dir: "assets/social",
    source: "assets/social/source",
    settings: socialSettings,
    render: (ctx) => ({
      ...socialOg.render(ctx),
      ...socialPostCover.render(ctx),
      ...socialBanners.render(ctx),
      ...socialThumbnail.render(ctx),
    }),
  },
  {
    id: "logos",
    dir: "assets/logos",
    source: "assets/logos/source",
    settings: logosSettings,
    render: logosRender,
  },
];

export const servedIconFiles = (material: string | null): string[] => [
  "favicon.svg",
  ...(material ? [] : ["favicon-light.svg"]),
  "favicon.ico",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "maskable-512.png",
  "site.webmanifest",
];

export const publicCopies: PublicCopy[] = [
  {
    id: "site-icons",
    from: "assets/logos/exports/hmziq",
    to: "apps/site/icons",
    files: servedIconFiles(hmziqMaterial("Hq")),
  },
  {
    id: "svelte-static",
    from: "assets/logos/exports/hmziq",
    to: "packages/brand-svelte/static",
    files: ["favicon.svg"],
  },
  {
    id: "site-media-logo",
    from: "assets/logos/exports/hmziq",
    to: "apps/site/public/media/logo",
    files: ["wordmark.svg", "wordmark-1024.png", "lockup.svg", "tile.svg", "mark-1024.png"],
  },
];

export const exportsDir = (target: Target): string => join(root, target.dir, "exports");
export const manifestPath = (target: Target): string => join(exportsDir(target), "manifest.json");

export const rendererVersions: Record<string, string> = (() => {
  const require = createRequire(join(root, "package.json"));
  const at = (name: string): string =>
    (JSON.parse(readFileSync(require.resolve(`${name}/package.json`), "utf8")) as { version: string }).version;
  return {
    "@resvg/resvg-js": at("@resvg/resvg-js"),
    "opentype.js": at("opentype.js"),
    "ico-encoder": "brand-core/buildIco",
    sharp: at("sharp"),
    libvips: sharp.versions.vips ?? "unknown",
  };
})();

function* walk(dir: string): Generator<string> {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

export function* exportFiles(dir: string): Generator<string> {
  for (const abs of walk(dir)) yield relative(dir, abs).split(sep).join("/");
}

export function targetInputs(target: Target): Input[] {
  const files = new Map<string, string>();
  const add = (abs: string): void => {
    const path = relative(root, abs);
    files.set(path, sha256(readFileSync(abs)));
  };
  const extra = target.id === "logos" ? logosExtraInputs : socialExtraInputs;
  for (const path of [...sharedBaseInputs, ...extra]) add(join(root, path));
  const wantedFonts = new Set(target.settings.fonts);
  for (const path of walk(join(root, "assets/fonts"))) {
    if (!staticFontExts.test(path)) continue;
    const name = relative(join(root, "assets/fonts"), path);
    if (wantedFonts.has(name)) add(path);
  }
  for (const path of walk(join(root, target.source))) add(path);
  return [...files].map(([path, hash]) => ({ path, sha256: hash })).sort((a, b) => (a.path < b.path ? -1 : 1));
}

export function targetDigest(target: Target): { inputs: Input[]; sha256: string } {
  const inputs = targetInputs(target);
  const matter = JSON.stringify({ inputs, renderers: rendererVersions, settings: target.settings });
  return { inputs, sha256: sha256(Buffer.from(matter)) };
}

export function dimensions(name: string, bytes: Buffer): { width?: number; height?: number } {
  if (name.endsWith(".png")) {
    if (bytes.length < 24 || bytes.readUInt32BE(0) !== 0x89504e47) return {};
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (name.endsWith(".svg")) {
    const m = bytes.toString("utf8").match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    return m ? { width: Math.round(Number(m[1])), height: Math.round(Number(m[2])) } : {};
  }
  return {};
}

export function fileEntry(_dir: string, name: string, bytes: Buffer): FileEntry {
  return { path: name, sha256: sha256(bytes), bytes: bytes.length, ...dimensions(name, bytes) };
}
