/**
 * One site config per site: identity, nav, footer, socials and the defaults
 * every kit piece reads. A site writes `export default defineSite({...})` in
 * its own module; explicit props on a piece always win over the config.
 */

import { resolveCredit, type Credit, type CreditInput } from "./credit"
import type { SiteId } from "./family"
import { formatDate, type MonthStyle } from "./format"
import { joinBase, stripBase } from "./paths"
import type { SocialPlatform } from "./social"
import { deepMerge, resolveStrings, type DeepPartial, type KitStrings } from "./strings"
import { toneFor, type CategoryTone } from "./tones"
import type { Author, DateInput, FamilyEntry, FooterColumn, HeadImage, NavCta, NavItem, Newsletter, Social, ThemeMode } from "./vocabulary"

export type { Credit, CreditInput, DeepPartial, FamilyEntry, KitStrings, SiteId }

/** The family row: its name and the sites in it (this site is left out of the row). */
export type FamilyInput = readonly FamilyEntry[] | { title?: string; sites: readonly FamilyEntry[] }

/**
 * Site input without `id` and `url`, ready to share between sites: a team's
 * family row, author, socials, strings. Pass it as `preset` (or spread it).
 */
export type SitePreset = Partial<Omit<SiteInput, "id" | "url" | "preset">>

/** The footer's arrangement. */
export type FooterVariant = "calm" | "columns" | "simple" | "minimal"

export interface SiteInput {
  /** The site's id: its entry in `family` (if any) and its core icon pack. */
  id: string
  /** Production origin, e.g. https://example.com. */
  url: string
  /** Default "/". */
  basePath?: string
  /** Titles and og:site_name; default this site's family entry name, then `id`. */
  name?: string
  /** Manifest short_name; default `name`. */
  shortName?: string
  /** The logo's word; default `id`. */
  wordmark?: string
  /** The small line after the wordmark ("by Ada"); default this site's family entry maker. `false` shows none. */
  maker?: string | false
  tagline?: string
  /** Default meta description; default `tagline`. */
  description?: string
  /** `<html lang>`; default "en". */
  lang?: string
  /** og:locale; default "en_US". */
  locale?: string
  nav?: readonly NavItem[]
  cta?: NavCta
  /** The header's outline GitHub button. */
  github?: string
  footer?: { variant?: FooterVariant; columns?: readonly FooterColumn[] }
  socials?: readonly Social[]
  newsletter?: Newsletter
  author?: Author
  /** The footer's family row: other sites by the same people. Default: none. */
  family?: FamilyInput
  /** The chrome words, a deep partial over the kit's English defaults. */
  strings?: DeepPartial<KitStrings>
  /**
   * The kit's credit line in the footer. Default `true`: keep it on for free
   * personal use, as the kit's license asks. `{ label }` rewords it (it must
   * still name the kit). `false` is only for holders of a paid license (and
   * the kit maker's own sites). Commercial use needs a paid license either way.
   */
  credit?: CreditInput
  /** Shared input merged under this one (deeply; this input wins). See `@hmziq/brand-core/presets/hmziq`. */
  preset?: SitePreset | readonly SitePreset[]
  topics?: {
    tones?: Readonly<Record<string, CategoryTone>>
    palette?: readonly CategoryTone[]
    label?: (topic: string) => string
    href?: (topic: string) => string
  }
  tags?: { label?: (tag: string) => string; href?: (tag: string) => string }
  /** Default holder: the site's name. */
  copyright?: { holder?: string; href?: string }
  /** The giant word the footer signs off with. Default: the wordmark. `false` shows none. */
  signature?: string | false
  /** Default "short". */
  dates?: { month?: MonthStyle }
  feeds?: { rss?: string; atom?: string; json?: string; title?: string }
  /** Site-default share images; base-less paths. */
  og?: { image?: HeadImage; xImage?: HeadImage }
  /** `true`: serve core's icon pack for `id` (default only when the site is in its own `family`); `{ dir }`: the site's own pack; `false`: none. */
  icons?: boolean | { dir: string }
  /** Default "dark", stored under "theme". */
  theme?: { default?: ThemeMode; storageKey?: string }
}

export interface Site {
  id: string
  /** This site's family entry, when its id is in `family`. */
  entry?: FamilyEntry
  /** Every other family site, for the family row. */
  others: readonly FamilyEntry[]
  /** The family row: its name and every site in it (this one included). */
  family: { title: string; sites: readonly FamilyEntry[] }
  /** The chrome words: the kit's defaults with the site's overrides. */
  strings: KitStrings
  /** The kit's credit line, or `false`. */
  credit: Credit
  name: string
  shortName: string
  wordmark: string
  maker?: string
  url: string
  basePath: string
  tagline?: string
  description?: string
  lang: string
  locale: string
  nav: readonly NavItem[]
  cta?: NavCta
  github?: string
  footer: { variant: FooterVariant; columns: readonly FooterColumn[] }
  socials: readonly Social[]
  newsletter?: Newsletter
  author?: Author
  signature: string | false
  feeds: NonNullable<SiteInput["feeds"]>
  og: NonNullable<SiteInput["og"]>
  icons: boolean | { dir: string }
  theme: { default: ThemeMode; storageKey: string }
  copyright: { holder: string; href?: string }
  /** The build year (UTC). */
  year: number
  /** "© 2026 Acme." */
  legal: string
  /** A site path with the base in front; absolute URLs, mailto:, #, ? and // pass through. */
  link(path: string): string
  /** Whether a nav item is the current page: strips the base, segment-aware, "/" only matches "/". */
  isCurrent(item: Pick<NavItem, "href" | "match">, path: string): boolean
  /** Absolute http(s) or // URLs on another host. mailto: and site paths never are. */
  isExternal(href: string): boolean
  topicTone(topic: string): CategoryTone
  topicLabel(topic: string): string
  /** A topic's page, based; absent when the config gives none. */
  topicHref?: (topic: string) => string
  tagLabel(tag: string): string
  /** A tag's page, based; absent when the config gives none. */
  tagHref?: (tag: string) => string
  /** A date in the site's month style. */
  date(input: DateInput): string
  /** The handle on a platform ("acme" for x), from `handle` or the profile URL. */
  handle(platform: SocialPlatform): string | undefined
}

const ABSOLUTE = /^[a-z][a-z\d+.-]*:/i

/** A pathname without query, hash or trailing slash ("/" stays "/"). */
function cleanPath(path: string): string {
  const bare = path.replace(/[?#].*$/, "") || "/"
  return bare.length > 1 ? bare.replace(/\/+$/, "") || "/" : bare
}

/** The path segments that come before a handle in a profile URL. */
const HANDLE_PREFIXES = new Set(["in", "company", "profile", "u", "user", "users", "c", "channel"])

function handleFromHref(href: string): string | undefined {
  if (/^mailto:/i.test(href)) return href.replace(/^mailto:/i, "").replace(/\?.*$/, "") || undefined
  try {
    const segments = new URL(href.startsWith("//") ? `https:${href}` : href).pathname.split("/").filter(Boolean)
    const first = segments[0] && HANDLE_PREFIXES.has(segments[0].toLowerCase()) ? segments[1] : segments[0]
    return first ? decodeURIComponent(first).replace(/^@/, "") : undefined
  } catch {
    return undefined
  }
}

/** Merges presets under a site's input: deep for plain objects, arrays and functions replace. */
export function mergeSite(input: SiteInput): SiteInput {
  if (!input.preset) return input
  const presets = (Array.isArray(input.preset) ? input.preset : [input.preset]) as readonly SitePreset[]
  const { preset: _preset, ...own } = input
  const base = presets.reduce<SitePreset>((acc, p) => deepMerge(acc, p), {})
  return deepMerge(base as SiteInput, own)
}

/** A mark symbol's shader material from a family list, or `null` (a bare mark). */
export function familyMaterial(symbol: string, sites: readonly FamilyEntry[] = []): string | null {
  return sites.find((entry) => entry.symbol === symbol)?.material ?? null
}

/** Builds a site config. Every default is neutral; identity comes from the input (or a preset). */
export function defineSite(siteInput: SiteInput): Site {
  const input = mergeSite(siteInput)
  const id = input.id
  const familyInput = input.family
  const familySites: readonly FamilyEntry[] = !familyInput ? [] : "sites" in familyInput ? familyInput.sites : (familyInput as readonly FamilyEntry[])
  const strings = resolveStrings(input.strings)
  const familyTitle = (familyInput && "sites" in familyInput ? familyInput.title : undefined) ?? strings.footer.family
  const entry: FamilyEntry | undefined = familySites.find((e) => e.id === id)
  const others: readonly FamilyEntry[] = familySites.filter((e) => e.id !== id)
  const url = input.url.replace(/\/+$/, "")
  const basePath = input.basePath?.trim() || "/"
  const name = input.name ?? entry?.name ?? id
  const wordmark = input.wordmark ?? id
  const maker = input.maker === false ? undefined : (input.maker ?? entry?.maker)
  const year = new Date().getUTCFullYear()
  const holder = input.copyright?.holder ?? name
  const monthStyle = input.dates?.month ?? "short"
  const topics = input.topics ?? {}
  const socials = input.socials ?? []
  let host: string | undefined
  try {
    host = new URL(url).host
  } catch {
    host = undefined
  }

  const link = (path: string) => joinBase(basePath, path)

  const isExternal = (href: string): boolean => {
    const h = href.trim()
    if (/^mailto:/i.test(h)) return false
    if (!ABSOLUTE.test(h) && !h.startsWith("//")) return false
    try {
      const target = new URL(h.startsWith("//") ? `https:${h}` : h)
      if (target.protocol !== "http:" && target.protocol !== "https:") return false
      return target.host !== host
    } catch {
      return false
    }
  }

  const topicTone = (topic: string): CategoryTone => {
    const tones = topics.tones
    if (tones) {
      if (tones[topic]) return tones[topic]
      const key = Object.keys(tones).find((k) => k.toLowerCase() === topic.toLowerCase())
      if (key) return tones[key]
    }
    return toneFor(topic, topics.palette)
  }

  const topicHrefInput = topics.href
  const tagHrefInput = input.tags?.href

  return {
    id,
    entry,
    others,
    family: { title: familyTitle, sites: familySites },
    strings,
    credit: resolveCredit(input.credit),
    name,
    shortName: input.shortName ?? name,
    wordmark,
    maker,
    url,
    basePath,
    tagline: input.tagline,
    description: input.description ?? input.tagline,
    lang: input.lang ?? "en",
    locale: input.locale ?? "en_US",
    nav: input.nav ?? [],
    cta: input.cta,
    github: input.github,
    footer: { variant: input.footer?.variant ?? "columns", columns: input.footer?.columns ?? [] },
    socials,
    newsletter: input.newsletter,
    author: input.author,
    signature: input.signature ?? wordmark,
    feeds: input.feeds ?? {},
    og: input.og ?? {},
    icons: input.icons ?? Boolean(entry),
    theme: { default: input.theme?.default ?? "dark", storageKey: input.theme?.storageKey ?? "theme" },
    copyright: { holder, href: input.copyright?.href },
    year,
    legal: `© ${year} ${holder}.`,
    link,
    isCurrent: (item, path) => isCurrent(item, path, basePath),
    isExternal,
    topicTone,
    topicLabel: (topic) => topics.label?.(topic) ?? topic,
    topicHref: topicHrefInput ? (topic) => link(topicHrefInput(topic)) : undefined,
    tagLabel: (tag) => input.tags?.label?.(tag) ?? tag,
    tagHref: tagHrefInput ? (tag) => link(tagHrefInput(tag)) : undefined,
    date: (value) => formatDate(value, { month: monthStyle }),
    handle: (platform) => {
      const social = socials.find((s) => s.platform === platform)
      if (!social) return undefined
      return social.handle?.replace(/^@/, "") ?? handleFromHref(social.href)
    },
  }
}

/**
 * Whether a nav item is current for `path` on a site served under `basePath`:
 * the base comes off `path` (item hrefs are site paths, without the base, as
 * in the site config), query, hash and trailing slashes are ignored,
 * a match is segment-aware ("/blog" matches "/blog/a", not "/blogger"), and
 * "/" only matches "/". `match` adds more paths; external hrefs never match.
 */
export function isCurrent(item: Pick<NavItem, "href" | "match">, path: string, basePath = "/"): boolean {
  const here = cleanPath(stripBase(basePath, cleanPath(path)))
  const candidates = [item.href, ...(item.match ?? [])].filter((c): c is string => typeof c === "string" && c.startsWith("/") && !c.startsWith("//"))
  return candidates.some((c) => {
    const target = cleanPath(c)
    if (target === "/") return here === "/"
    return here === target || here.startsWith(`${target}/`)
  })
}
