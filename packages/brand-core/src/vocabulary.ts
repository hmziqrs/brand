/**
 * The words every kit piece shares: one type per concept, so a post, a link,
 * a picture or a nav item has the same shape in every block and site config.
 * Types only; no runtime code.
 */

import type { LineArtKind } from "./motion/line-art"
import type { SocialPlatform } from "./social"
import type { CategoryTone, Tone } from "./tones"
import type { ThemeMode } from "./theme"
import type { HeadImage } from "./head"

export type { CategoryTone, HeadImage, LineArtKind, SocialPlatform, ThemeMode, Tone }

/** A date as a `Date`, an ISO day ("2026-05-10"), a month with no day ("2026-05-XX"), or words that pass through as written. */
export type DateInput = Date | string

/** An imported image's metadata (Astro's `ImageMetadata` fits). */
export type ImageMeta = { src: string; width: number; height: number; format?: string }

/** A picture: a path or imported image, its alt text, and `lineArt` for line drawings made for dark pages (inverted on light ones). */
export type Picture = { src: string | ImageMeta; alt: string; width?: number; height?: number; lineArt?: boolean }

/** A link with its words. `external` opens in a new tab. */
export type Link = { label: string; href: string; external?: boolean }

/** A footer link; `tag` is a short word in a Tag after it ("New"). */
export type FooterLink = Link & { tag?: string }

/** One footer column: its name and links. */
export type FooterColumn = { title: string; links: readonly FooterLink[] }

/** A link in a nav item's menu, with a line under it and an optional icon component. */
export type NavChild = Link & { description?: string; icon?: unknown }

/**
 * One nav item. `match` lists more paths that mark it current (segment-aware,
 * so "/blog" matches "/blog/a" but not "/blogger"). `current` forces it.
 */
export type NavItem = { label: string; href?: string; match?: readonly string[]; children?: readonly NavChild[]; current?: boolean }

/** Where a nav piece shows: everywhere, desktop only or phone only. */
export type Placement = "both" | "desktop" | "phone"

/** The nav's call to action. */
export type NavCta = Link & { on?: Placement }

/** A social profile. `footer: false` keeps it out of the footer row. */
export type Social = { platform: SocialPlatform; href: string; label?: string; handle?: string; footer?: boolean }

/** Who wrote it: name, a link, a two-letter mark symbol or an avatar, and their socials. */
export type Author = { name: string; href?: string; symbol?: string; avatar?: Picture; socials?: readonly Social[] }

/**
 * A newsletter signup. `action` is where the form posts; `mode: "json"` posts
 * with fetch and reads a JSON answer, `"form"` is a plain form submit.
 * `page` is the newsletter page, `rss` the feed offered beside it, `rename`
 * maps the form's field names to the endpoint's.
 */
export type Newsletter = {
  action: string
  method?: "post" | "get"
  mode?: "json" | "form"
  page?: string
  note?: string
  rss?: string
  rename?: Readonly<Record<string, string>>
  /** Seconds to wait after a 429 that names no wait (no `retryAfter` in the JSON, no Retry-After header). Default 600. */
  retryAfter?: number
}

/** A section's width. */
export type Width = "narrow" | "wide"

/** How a section lays out its head and body. */
export type Layout = "stack" | "split" | "center"

/** Which side a picture sits on. */
export type Side = "start" | "end"

/** The heading level a piece renders its title at. */
export type HeadingLevel = "h2" | "h3" | "p"

/** One post in a list, or the post a page is about. */
export type PostItem = {
  title: string
  summary?: string
  /** A Date or a date string; shown as "May 10, 2026". */
  date: DateInput
  /** When the post changed after publishing. */
  updated?: DateInput
  /** "4 min read". */
  readingTime?: string
  /** Its reading time in minutes, for a topic's total. */
  minutes?: number
  /** The post's category, as a colored tag. */
  topic?: string
  /** Overrides the topic's tone from the site config. */
  tone?: Tone
  href?: string
  cover?: Picture
  /** The post's line drawing, when it has no cover. */
  art?: LineArtKind
  /** Its tags, without the #. */
  tags?: readonly string[]
  /** Its number on the blog, oldest first. */
  number?: number
}

/** A topic on a front page: how many posts, their minutes and the newest one's title. */
export type TopicShelf = { topic: string; count: number; minutes?: number; latest?: string; tone?: Tone }

/** One entry of a table of contents. */
export type TocItem = { id: string; label: string; depth?: 2 | 3 }

/** One contact channel. `handle` is never shown for a mailto: link. */
export type Channel<Icon = unknown> = {
  name: string
  summary?: string
  /** @deprecated Use `summary`. */
  note?: string
  href: string
  platform?: SocialPlatform
  icon?: Icon
  handle?: string
  /** The card in solid oxide: the channel to use first (cards only). */
  oxide?: boolean
}

/**
 * One site in a family of sites (the footer's family row): its name, its
 * two-letter mark symbol, where it lives, a short note, the shader material
 * its mark wears (`null`: bare) and the maker line under its wordmark.
 */
export interface FamilyEntry {
  readonly id: string
  readonly name: string
  readonly symbol: string
  readonly href: string
  readonly note: string
  readonly material: string | null
  readonly maker?: string
}
