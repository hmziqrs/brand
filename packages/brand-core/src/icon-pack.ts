// The served icon pack. Roster packs ship in core at icons/<site-id>/ (rendered by
// `bun run render-assets --only logos`); the integration serves them at the site base.
import { joinBase } from "./paths"

/** Every file a site serves from its pack. favicon-light.svg exists only for bare (non-metal) marks. */
export const iconPackFiles = [
  "favicon.svg",
  "favicon-light.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "maskable-512.png",
  "site.webmanifest",
] as const

export type IconPackFile = (typeof iconPackFiles)[number]

const contentTypes: Record<string, string> = {
  svg: "image/svg+xml",
  ico: "image/x-icon",
  png: "image/png",
  webmanifest: "application/manifest+json",
  json: "application/json",
}

/** The Content-Type for a pack file name, `application/octet-stream` when unknown. */
export function iconContentType(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  return contentTypes[ext] ?? "application/octet-stream"
}

export interface WebManifestIcon {
  src: string
  sizes?: string
  type?: string
  purpose?: string
}

export interface WebManifest {
  name?: string
  short_name?: string
  id?: string
  start_url?: string
  scope?: string
  icons?: WebManifestIcon[]
  display?: string
  background_color?: string
  theme_color?: string
  [key: string]: unknown
}

/**
 * The site's manifest body from the pack's site.webmanifest: keeps the colors,
 * display and icons, sets name / short_name, and sets id, start_url and scope to
 * the site base. Icon srcs become relative to the manifest, so they follow the base.
 */
export function webManifest(pack: string | WebManifest, options: { name: string; shortName?: string; base?: string }): string {
  const source: WebManifest = typeof pack === "string" ? JSON.parse(pack) : pack
  const home = joinBase(options.base ?? "/", "/")
  const manifest: WebManifest = {
    ...source,
    name: options.name,
    short_name: options.shortName ?? options.name,
    id: home,
    start_url: home,
    scope: home,
    icons: (source.icons ?? []).map((icon) => ({ ...icon, src: icon.src.replace(/^\/+/, "") })),
  }
  return `${JSON.stringify(manifest, null, 2)}\n`
}
