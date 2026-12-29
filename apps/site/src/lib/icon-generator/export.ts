import { buildIco, buildZip, type ZipEntry } from "./archive.ts";
import { iconPalette, surfaceColors } from "./palette.ts";
import { buildStandaloneSvg, renderIconPng } from "./raster.ts";
import { isMaterialSurface, type IconConfig, type IconPngSize } from "./types.ts";

const encoder = new TextEncoder();

export function slugifyName(name: string): string {
  const clean = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "brand";
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime: string): void {
  const part: BlobPart =
    bytes.buffer instanceof ArrayBuffer && bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? (bytes as Uint8Array<ArrayBuffer>)
      : new Uint8Array(bytes);
  const blob = new Blob([part], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadSvg(config: IconConfig): Promise<void> {
  const svg = await buildStandaloneSvg(config, { size: 512 });
  const slug = slugifyName(config.projectName || config.symbol);
  downloadBytes(encoder.encode(svg), `${slug}-${config.shape}.svg`, "image/svg+xml;charset=utf-8");
}

export async function downloadPng(config: IconConfig, size: IconPngSize): Promise<void> {
  const bytes = await renderIconPng(config, { size });
  const slug = slugifyName(config.projectName || config.symbol);
  downloadBytes(bytes, `${slug}-${config.shape}-${size}.png`, "image/png");
}

function buildManifest(config: IconConfig): string {
  const name = config.projectName.trim() || config.symbol.trim() || "Brand";
  const bg = surfaceColors(config.surface).bg;
  return `${JSON.stringify(
    {
      name,
      short_name: name,
      icons: [
        { src: "icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
      display: "standalone",
      background_color: bg,
      theme_color: bg,
    },
    null,
    2,
  )}\n`;
}

function buildHeadHtml(): string {
  return [
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />`,
    `<link rel="icon" href="/favicon.ico" sizes="32x32" />`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
    `<link rel="manifest" href="/site.webmanifest" />`,
    `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${iconPalette.darkSurface}" />`,
    `<meta name="theme-color" media="(prefers-color-scheme: light)" content="${iconPalette.lightSurface}" />`,
    "",
  ].join("\n");
}

export async function downloadIconPack(config: IconConfig): Promise<void> {
  const slug = slugifyName(config.projectName || config.symbol);
  const hasLightSwap = !isMaterialSurface(config.surface) && config.surface !== "brand";
  const swapSurface = config.surface === "light-tile" ? "dark-tile" : "light-tile";

  const sameCircle = config.shape === "circle";
  const sameRounded = config.shape === "rounded";
  const selectedSvgPromise = buildStandaloneSvg(config, { size: 512 });
  const icon512Promise = renderIconPng(config, { size: 512 });
  const icon1024Promise = renderIconPng(config, { size: 1024 });

  const [
    selectedSvg,
    socialSvg,
    faviconSvg,
    faviconLightSvg,
    icon256,
    icon512,
    icon1024,
    social512,
    social1024,
    fav16,
    fav32,
    fav48,
    appleTouch,
    android192,
    android512,
    maskable512,
  ] = await Promise.all([
    selectedSvgPromise,
    sameCircle ? selectedSvgPromise : buildStandaloneSvg(config, { size: 512, shapeOverride: "circle" }),
    buildStandaloneSvg(config, { size: 32, shapeOverride: "rounded" }),
    hasLightSwap
      ? buildStandaloneSvg(config, { size: 32, shapeOverride: "rounded", surfaceOverride: swapSurface })
      : Promise.resolve(null),
    renderIconPng(config, { size: 256 }),
    icon512Promise,
    icon1024Promise,
    sameCircle ? icon512Promise : renderIconPng(config, { size: 512, shapeOverride: "circle" }),
    sameCircle ? icon1024Promise : renderIconPng(config, { size: 1024, shapeOverride: "circle" }),
    renderIconPng(config, { size: 16, shapeOverride: "rounded" }),
    renderIconPng(config, { size: 32, shapeOverride: "rounded" }),
    renderIconPng(config, { size: 48, shapeOverride: "rounded" }),
    renderIconPng(config, {
      size: 180,
      shapeOverride: "square",
      scaleOverride: config.source === "svg" ? Math.min(config.svgScale, 0.66) : 0.4,
    }),
    renderIconPng(config, { size: 192, shapeOverride: "rounded" }),
    sameRounded ? icon512Promise : renderIconPng(config, { size: 512, shapeOverride: "rounded" }),
    renderIconPng(config, {
      size: 512,
      shapeOverride: "square",
      scaleOverride: config.source === "svg" ? Math.min(config.svgScale, 0.54) : 0.34,
    }),
  ]);

  const icoBytes = buildIco([
    { size: 16, bytes: fav16 },
    { size: 32, bytes: fav32 },
    { size: 48, bytes: fav48 },
  ]);

  const entries: ZipEntry[] = [
    { name: `icon-${config.shape}.svg`, bytes: encoder.encode(selectedSvg) },
    { name: `icon-${config.shape}-256.png`, bytes: icon256 },
    { name: `icon-${config.shape}-512.png`, bytes: icon512 },
    { name: `icon-${config.shape}-1024.png`, bytes: icon1024 },
    { name: "social/avatar-circle.svg", bytes: encoder.encode(socialSvg) },
    { name: "social/avatar-circle-512.png", bytes: social512 },
    { name: "social/avatar-circle-1024.png", bytes: social1024 },
    { name: "web/favicon.svg", bytes: encoder.encode(faviconSvg) },
    ...(faviconLightSvg ? [{ name: "web/favicon-light.svg", bytes: encoder.encode(faviconLightSvg) }] : []),
    { name: "web/favicon.ico", bytes: icoBytes },
    { name: "web/apple-touch-icon.png", bytes: appleTouch },
    { name: "web/icon-192.png", bytes: android192 },
    { name: "web/icon-512.png", bytes: android512 },
    { name: "web/maskable-512.png", bytes: maskable512 },
    { name: "web/site.webmanifest", bytes: encoder.encode(buildManifest(config)) },
    { name: "web/head.html", bytes: encoder.encode(buildHeadHtml()) },
  ];

  const zipBytes = buildZip(entries);
  downloadBytes(zipBytes, `${slug}-icon-pack.zip`, "application/zip");
}
