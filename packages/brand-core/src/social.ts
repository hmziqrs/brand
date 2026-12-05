/**
 * The social registry: every platform a site links to or shares on, its name,
 * its glyph and its share link. Logos come from Simple Icons and sit one step
 * smaller than line icons; a platform with no Simple Icons logo (LinkedIn) is
 * written as its name (BRAND.md, icons).
 */

import { siBluesky, siDevdotto, siDiscord, siFacebook, siGithub, siInstagram, siMastodon, siMedium, siNpm, siReddit, siSubstack, siTelegram, siThreads, siTwitch, siX, siYcombinator, siYoutube } from "simple-icons"
import type { Tone } from "./tones"

export type SocialPlatform =
  | "x"
  | "github"
  | "linkedin"
  | "bluesky"
  | "mastodon"
  | "threads"
  | "youtube"
  | "twitch"
  | "instagram"
  | "discord"
  | "telegram"
  | "reddit"
  | "facebook"
  | "hackernews"
  | "npm"
  | "devto"
  | "substack"
  | "medium"
  | "rss"
  | "mail"
  | "link"

/** The Lucide icons a line glyph names. */
export type LineIcon = "mail" | "rss" | "link"

/**
 * brand-check-ignore-next-line scale
 * How a platform is drawn: a Simple Icons `logo` path (`size-3.5`, filled in
 * the text color), a Lucide `line` icon (`size-4`), or its `name` written out.
 */
export type SocialGlyph =
  // brand-check-ignore-next-line scale
  | { kind: "logo"; path: string; size: "size-3.5" }
  | { kind: "line"; icon: LineIcon; size: "size-4" }
  | { kind: "name"; text: string }

/** What a share link needs: the page's absolute URL, its title, and the X handle to credit (without @). */
export type ShareInput = { url: string; title: string; via?: string }

export type SocialPlatformInfo = {
  label: string
  glyph: SocialGlyph
  /** Hosts a profile URL lives on; subdomains match too. */
  hosts: readonly string[]
  /** Other names people write for it, matched without case, spaces or punctuation. */
  aliases: readonly string[]
  /** The color a share button takes on hover in `hover="brand"` (none for X: it has no brand hue in the palette). */
  tone?: Tone
  share?: (input: ShareInput) => string
}

// brand-check-ignore-next-line scale
const logo = (path: string): SocialGlyph => ({ kind: "logo", path, size: "size-3.5" })
const line = (icon: LineIcon): SocialGlyph => ({ kind: "line", icon, size: "size-4" })
const e = encodeURIComponent

export const socialPlatforms: Readonly<Record<SocialPlatform, SocialPlatformInfo>> = {
  x: {
    label: "X",
    glyph: logo(siX.path),
    hosts: ["x.com", "twitter.com"],
    aliases: ["twitter", "x (twitter)", "x.com"],
    share: ({ url, title, via }) => {
      const handle = via?.trim().replace(/^@/, "")
      return `https://x.com/intent/tweet?text=${e(title)}&url=${e(url)}${handle ? `&via=${e(handle)}` : ""}`
    },
  },
  github: { label: "GitHub", glyph: logo(siGithub.path), hosts: ["github.com"], aliases: ["gh"] },
  linkedin: {
    label: "LinkedIn",
    glyph: { kind: "name", text: "LinkedIn" },
    hosts: ["linkedin.com", "lnkd.in"],
    aliases: [],
    tone: "blue",
    share: ({ url }) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}`,
  },
  bluesky: {
    label: "Bluesky",
    glyph: logo(siBluesky.path),
    hosts: ["bsky.app"],
    aliases: ["bsky"],
    tone: "blue",
    share: ({ url, title }) => `https://bsky.app/intent/compose?text=${e(`${title} ${url}`)}`,
  },
  mastodon: { label: "Mastodon", glyph: logo(siMastodon.path), hosts: ["mastodon.social", "mastodon.online", "fosstodon.org", "hachyderm.io"], aliases: [] },
  threads: { label: "Threads", glyph: logo(siThreads.path), hosts: ["threads.net", "threads.com"], aliases: [] },
  youtube: { label: "YouTube", glyph: logo(siYoutube.path), hosts: ["youtube.com", "youtu.be"], aliases: ["yt"] },
  twitch: { label: "Twitch", glyph: logo(siTwitch.path), hosts: ["twitch.tv"], aliases: [] },
  instagram: { label: "Instagram", glyph: logo(siInstagram.path), hosts: ["instagram.com"], aliases: ["ig", "insta"] },
  discord: { label: "Discord", glyph: logo(siDiscord.path), hosts: ["discord.com", "discord.gg"], aliases: [] },
  telegram: {
    label: "Telegram",
    glyph: logo(siTelegram.path),
    hosts: ["t.me", "telegram.me", "telegram.org"],
    aliases: ["tg"],
    tone: "teal",
    share: ({ url, title }) => `https://t.me/share/url?url=${e(url)}&text=${e(title)}`,
  },
  reddit: {
    label: "Reddit",
    glyph: logo(siReddit.path),
    hosts: ["reddit.com", "redd.it"],
    aliases: [],
    tone: "red",
    share: ({ url, title }) => `https://www.reddit.com/submit?url=${e(url)}&title=${e(title)}`,
  },
  facebook: {
    label: "Facebook",
    glyph: logo(siFacebook.path),
    hosts: ["facebook.com", "fb.com"],
    aliases: ["fb"],
    tone: "blue",
    share: ({ url }) => `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`,
  },
  hackernews: {
    label: "Hacker News",
    glyph: logo(siYcombinator.path),
    hosts: ["news.ycombinator.com"],
    aliases: ["hn", "ycombinator", "y combinator"],
    tone: "orange",
    share: ({ url, title }) => `https://news.ycombinator.com/submitlink?u=${e(url)}&t=${e(title)}`,
  },
  npm: { label: "npm", glyph: logo(siNpm.path), hosts: ["npmjs.com", "npm.im"], aliases: [] },
  devto: { label: "DEV", glyph: logo(siDevdotto.path), hosts: ["dev.to"], aliases: ["dev", "dev.to"] },
  substack: { label: "Substack", glyph: logo(siSubstack.path), hosts: ["substack.com"], aliases: [] },
  medium: { label: "Medium", glyph: logo(siMedium.path), hosts: ["medium.com"], aliases: [] },
  rss: { label: "RSS", glyph: line("rss"), hosts: [], aliases: ["feed", "atom", "rss feed", "json feed"] },
  mail: {
    label: "Email",
    glyph: line("mail"),
    hosts: [],
    aliases: ["email", "e-mail", "mailto"],
    share: ({ url, title }) => `mailto:?subject=${e(title)}&body=${e(url)}`,
  },
  link: { label: "Website", glyph: line("link"), hosts: [], aliases: ["website", "site", "web", "homepage", "url"] },
}

/** Platforms you can share a page on. */
export type SharePlatform = "x" | "linkedin" | "bluesky" | "telegram" | "reddit" | "facebook" | "hackernews" | "mail"

/** The share row's default networks, in order. */
export const shareOrder: readonly SharePlatform[] = ["x", "linkedin", "hackernews", "reddit", "facebook", "telegram"]

const platformIds = Object.keys(socialPlatforms) as SocialPlatform[]

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")

const byName = new Map<string, SocialPlatform>()
for (const id of platformIds) {
  const info = socialPlatforms[id]
  for (const name of [id, info.label, ...info.aliases]) if (!byName.has(squash(name))) byName.set(squash(name), id)
}

const FEED_PATH = /(?:^|\/)(?:rss|atom|feed)(?:\.xml|\.json)?\/?$|\.(?:rss|atom)$|\/feed\.(?:xml|json)$/i

function platformOfUrl(raw: string): SocialPlatform | undefined {
  let url: URL
  try {
    url = new URL(raw.startsWith("//") ? `https:${raw}` : /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`)
  } catch {
    return undefined
  }
  if (url.protocol === "mailto:") return "mail"
  if (url.protocol !== "http:" && url.protocol !== "https:") return undefined
  const host = url.hostname.toLowerCase().replace(/^(?:www|m|mobile)\./, "")
  for (const id of platformIds) {
    if (socialPlatforms[id].hosts.some((h) => host === h || host.endsWith(`.${h}`))) return id
  }
  if (/(?:^|\.)mastodon\./.test(host)) return "mastodon"
  if (FEED_PATH.test(url.pathname)) return "rss"
  return undefined
}

/**
 * The platform a name or URL points at: "X", "twitter", "Hacker News",
 * "mail", `https://x.com/acme`, `mailto:a@b.c`, `github.com/acme`.
 * Undefined when it names none (fall back to "link" for a plain website).
 */
export function platformOf(nameOrHref: string): SocialPlatform | undefined {
  const s = nameOrHref.trim()
  if (!s) return undefined
  if (/^mailto:/i.test(s)) return "mail"
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(s) || s.startsWith("//")) return platformOfUrl(s)
  const named = byName.get(squash(s))
  if (named) return named
  // A bare host with or without a path: "github.com/acme".
  if (!/\s/.test(s) && /^[\w-]+(?:\.[\w-]+)+(?:[/?#]|$)/.test(s)) return platformOfUrl(s)
  return undefined
}

/** How to draw a platform. */
export const socialIcon = (platform: SocialPlatform): SocialGlyph => socialPlatforms[platform].glyph

/** A platform's name as written: "GitHub", "Hacker News". */
export const socialLabel = (platform: SocialPlatform): string => socialPlatforms[platform].label

/** Whether a platform has a share link. */
export const canShare = (platform: SocialPlatform): platform is SharePlatform => Boolean(socialPlatforms[platform].share)

/** The link that shares a page on a platform, every part URL-encoded; undefined for a platform with no share link. */
export function shareHref(platform: SharePlatform, input: ShareInput): string
export function shareHref(platform: SocialPlatform, input: ShareInput): string | undefined
export function shareHref(platform: SocialPlatform, input: ShareInput): string | undefined {
  return socialPlatforms[platform].share?.(input)
}
