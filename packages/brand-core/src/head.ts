// Head tags for a page: description, robots, canonical, icons, theme color,
// Open Graph, article, X cards and feed links, in one fixed order, with every
// absolute URL built on one origin. Kit heads render the result; they never
// assemble these tags by hand.
import { color, readTheme, toHex } from "./color"
import { absoluteUrl, joinBase } from "./paths"
import { serializeJsonLd } from "./structured-data"

export interface HeadImage {
  /** Path or absolute URL. Page images are used as given; site images are based. */
  src: string
  width: number
  height: number
  alt: string
  /** MIME type. Guessed from the extension when left out. */
  type?: string
}

export type HeadFeedKind = "rss" | "atom" | "json"
export interface HeadFeed {
  href: string
  kind: HeadFeedKind
  /** Link title. Defaults to the site name. */
  title?: string
}

export type HeadDate = Date | string
export type HeadTwitter = { site?: string; creator?: string }

export interface HeadPage {
  title: string
  /** og:title and twitter:title when the share text differs from <title>. */
  shareTitle?: string
  description?: string
  /** Absolute URL or path (used as given, not based). false drops the tag. Default: the page's own URL. */
  canonical?: string | false
  type?: "website" | "article" | "profile"
  published?: HeadDate
  modified?: HeadDate
  /** article:author values (names or profile URLs). */
  authors?: readonly string[]
  section?: string
  tags?: readonly string[]
  /** The share image. false: none. Default: the site's og image. */
  image?: HeadImage | false
  /** The X card image. false: none. Default: image, then the site's og.xImage, then og.image. */
  xImage?: HeadImage | false
  card?: "summary" | "summary_large_image"
  noindex?: boolean
  robots?: string
  locale?: string
  twitter?: HeadTwitter | false
  /** Feed links. false: none. Default: the site's feeds. */
  feeds?: readonly HeadFeed[] | false
  /** JSON-LD objects, serialized into `jsonLd`. */
  structuredData?: object | readonly object[]
}

export interface HeadSite {
  name: string
  description?: string
  locale?: string
  twitter?: HeadTwitter
  /** Site-default share images, base-less paths. */
  og?: { image?: HeadImage; xImage?: HeadImage }
  /** Base-less paths. */
  feeds?: readonly HeadFeed[]
}

export interface HeadContext {
  /** Production origin: every absolute URL is built on it. */
  origin: string
  /** Astro's base, e.g. "/" or "/blog/". */
  base: string
  /** The page's pathname as served, base included. */
  pathname: string
  /** theme-color values, see themeColors(). */
  colors: { dark: string; light: string }
  /** Icon pack links. `light` adds the light-page favicon swap. false: no icon links. */
  icons: { light: boolean } | false
}

export type HeadTag = { tag: "meta" | "link"; attrs: Record<string, string> }
export interface HeadResult {
  title: string
  tags: HeadTag[]
  jsonLd: string[]
}

const DEFAULT_ROBOTS = "index, follow, max-image-preview:large"
const NOINDEX_ROBOTS = "noindex, nofollow"
const feedTypes: Record<HeadFeedKind, string> = {
  rss: "application/rss+xml",
  atom: "application/atom+xml",
  json: "application/feed+json",
}

/** The page backgrounds from theme.css, as hex, for theme-color. */
export function themeColors(themeCss: string): { dark: string; light: string } {
  const tokens = readTheme(themeCss)
  return {
    dark: toHex(color(tokens.dark, "background").rgb),
    light: toHex(color(tokens.light, "background").rgb),
  }
}

/** "@handle" from "@a", "a", "https://twitter.com/a", "x.com/a?ref=b.c". Undefined when there is none. */
export function twitterHandle(value: string | undefined | null): string | undefined {
  if (!value) return undefined
  let v = value.trim()
  if (/[/]/.test(v) || /^(?:https?:)?\/\//i.test(v) || /^(?:www\.)?(?:x|twitter)\.com\b/i.test(v)) {
    v = v.replace(/^[a-z][a-z\d+.-]*:\/\//i, "").replace(/^\/\//, "")
    const slash = v.indexOf("/")
    v = slash === -1 ? "" : v.slice(slash + 1)
  }
  v = v.split(/[/?#]/)[0].replace(/^@/, "").trim()
  return v ? `@${v}` : undefined
}

const imageTypes: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  svg: "image/svg+xml",
}

/** The MIME type for an image path from its extension, or undefined. */
export function imageType(src: string): string | undefined {
  const ext = src.split(/[?#]/)[0].match(/\.([a-z\d]+)$/i)
  return ext ? imageTypes[ext[1].toLowerCase()] : undefined
}

/** Feed links from the site config's `feeds` shape. */
export function feedList(feeds: { rss?: string; atom?: string; json?: string; title?: string } | undefined): HeadFeed[] {
  if (!feeds) return []
  const out: HeadFeed[] = []
  for (const kind of ["rss", "atom", "json"] as const) {
    const href = feeds[kind]
    if (href) out.push({ href, kind, ...(feeds.title ? { title: feeds.title } : {}) })
  }
  return out
}

function isoDate(input: HeadDate): string {
  const date = input instanceof Date ? input : new Date(input)
  return Number.isNaN(date.getTime()) ? String(input) : date.toISOString()
}

/** Build every head tag for a page. Render `title` in <title>, `tags` in order, `jsonLd` in `<script type="application/ld+json">`. */
export function headTags(page: HeadPage, site: HeadSite, ctx: HeadContext): HeadResult {
  const tags: HeadTag[] = []
  const meta = (attrs: Record<string, string>) => tags.push({ tag: "meta", attrs })
  const link = (attrs: Record<string, string>) => tags.push({ tag: "link", attrs })
  const named = (name: string, content: string | undefined) => {
    if (content) meta({ name, content })
  }
  const property = (prop: string, content: string | undefined) => {
    if (content) meta({ property: prop, content })
  }
  const fromSite = (path: string) => absoluteUrl(ctx.origin, joinBase(ctx.base, path))
  const fromPage = (path: string) => absoluteUrl(ctx.origin, path)
  const based = (path: string) => joinBase(ctx.base, path)

  const shareTitle = page.shareTitle ?? page.title
  const description = page.description ?? site.description
  const pageUrl = absoluteUrl(ctx.origin, ctx.pathname)
  const canonical = page.canonical === false ? undefined : page.canonical ? fromPage(page.canonical) : pageUrl

  // Search
  named("description", description)
  named("robots", page.noindex ? NOINDEX_ROBOTS : (page.robots ?? DEFAULT_ROBOTS))
  if (canonical) link({ rel: "canonical", href: canonical })

  // Icons and browser chrome
  if (ctx.icons) {
    const svg = based("/favicon.svg")
    link(
      ctx.icons.light
        ? { rel: "icon", href: svg, type: "image/svg+xml", "data-theme-favicon": "", "data-dark": svg, "data-light": based("/favicon-light.svg") }
        : { rel: "icon", href: svg, type: "image/svg+xml" },
    )
    link({ rel: "icon", href: based("/favicon.ico"), sizes: "32x32" })
    link({ rel: "apple-touch-icon", href: based("/apple-touch-icon.png") })
    link({ rel: "manifest", href: based("/site.webmanifest") })
  }
  meta({ name: "theme-color", content: ctx.colors.dark, "data-theme-color": "", "data-dark": ctx.colors.dark, "data-light": ctx.colors.light })

  // Open Graph
  const type = page.type ?? "website"
  property("og:type", type)
  property("og:site_name", site.name)
  property("og:title", shareTitle)
  property("og:description", description)
  property("og:url", canonical ?? pageUrl)
  property("og:locale", page.locale ?? site.locale)

  const resolveImage = (image: HeadImage | false | undefined, sourced: "page" | "site") =>
    image ? { ...image, src: sourced === "page" ? fromPage(image.src) : fromSite(image.src) } : undefined
  const image = page.image === undefined ? resolveImage(site.og?.image, "site") : resolveImage(page.image, "page")
  if (image) {
    property("og:image", image.src)
    property("og:image:width", String(image.width))
    property("og:image:height", String(image.height))
    property("og:image:type", image.type ?? imageType(image.src))
    property("og:image:alt", image.alt)
  }

  if (type === "article") {
    if (page.published) property("article:published_time", isoDate(page.published))
    if (page.modified) property("article:modified_time", isoDate(page.modified))
    for (const author of page.authors ?? []) property("article:author", author)
    property("article:section", page.section)
    for (const tag of page.tags ?? []) property("article:tag", tag)
  }

  // X
  const xImage =
    page.xImage !== undefined
      ? resolveImage(page.xImage, "page")
      : page.image !== undefined
        ? resolveImage(page.image, "page")
        : resolveImage(site.og?.xImage ?? site.og?.image, "site")
  named("twitter:card", page.card ?? (xImage ? "summary_large_image" : "summary"))
  if (page.twitter !== false) {
    named("twitter:site", twitterHandle(page.twitter?.site ?? site.twitter?.site))
    named("twitter:creator", twitterHandle(page.twitter?.creator ?? site.twitter?.creator))
  }
  named("twitter:title", shareTitle)
  named("twitter:description", description)
  if (xImage) {
    named("twitter:image", xImage.src)
    named("twitter:image:alt", xImage.alt)
  }

  // Feeds
  const feeds = page.feeds === false ? [] : page.feeds ? page.feeds.map((f) => ({ ...f, href: fromPage(f.href) })) : (site.feeds ?? []).map((f) => ({ ...f, href: fromSite(f.href) }))
  for (const feed of feeds) {
    link({ rel: "alternate", type: feedTypes[feed.kind], title: feed.title ?? site.name, href: feed.href })
  }

  const data = page.structuredData === undefined ? [] : Array.isArray(page.structuredData) ? page.structuredData : [page.structuredData]
  return { title: page.title, tags, jsonLd: data.map((d) => serializeJsonLd(d)) }
}
