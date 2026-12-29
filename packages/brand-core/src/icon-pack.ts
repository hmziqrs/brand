import { joinBase } from "./paths.ts";

export const iconPackFiles = [
  "favicon.svg",
  "favicon-light.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "maskable-512.png",
  "site.webmanifest",
] as const;

export type IconPackFile = (typeof iconPackFiles)[number];

const contentTypes: Record<string, string> = {
  svg: "image/svg+xml",
  ico: "image/x-icon",
  png: "image/png",
  webmanifest: "application/manifest+json",
  json: "application/json",
};

export function iconContentType(name: string): string {
  const dot = name.lastIndexOf(".");
  const ext = dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
  return contentTypes[ext] ?? "application/octet-stream";
}

export interface IcoEntry {
  size: number;
  bytes: Uint8Array;
}

export function buildIco(entries: readonly IcoEntry[]): Uint8Array {
  const headerSize = 6 + entries.length * 16;
  let totalBytes = headerSize;
  for (const entry of entries) totalBytes += entry.bytes.length;
  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, entries.length, true);

  let offset = headerSize;
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (!entry) continue;
    const dir = 6 + index * 16;
    const dim = entry.size >= 256 ? 0 : entry.size;
    out[dir] = dim;
    out[dir + 1] = dim;
    out[dir + 2] = 0;
    out[dir + 3] = 0;
    view.setUint16(dir + 4, 1, true);
    view.setUint16(dir + 6, 32, true);
    view.setUint32(dir + 8, entry.bytes.length, true);
    view.setUint32(dir + 12, offset, true);
    out.set(entry.bytes, offset);
    offset += entry.bytes.length;
  }

  return out;
}

export interface WebManifestIcon {
  src: string;
  sizes?: string;
  type?: string;
  purpose?: string;
}

export interface WebManifest {
  name?: string;
  short_name?: string;
  id?: string;
  start_url?: string;
  scope?: string;
  icons?: WebManifestIcon[];
  display?: string;
  background_color?: string;
  theme_color?: string;
  [key: string]: unknown;
}

export function webManifest(
  pack: string | WebManifest,
  options: { name: string; shortName?: string; base?: string },
): string {
  const source: WebManifest = typeof pack === "string" ? JSON.parse(pack) : pack;
  const home = joinBase(options.base ?? "/", "/");
  const manifest: WebManifest = {
    ...source,
    name: options.name,
    short_name: options.shortName ?? options.name,
    id: home,
    start_url: home,
    scope: home,
    icons: (source.icons ?? []).map((icon) => ({ ...icon, src: icon.src.replace(/^\/+/, "") })),
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}
