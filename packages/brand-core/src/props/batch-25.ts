import type { HeadTwitter } from "../head";
import type { LineArtKind } from "../motion/line-art";
import type { PostSection } from "../data";
import type { Tone } from "../tones";
import type { Author, DateInput, FooterColumn, HeadingLevel, Link, NavCta, Newsletter, Picture, PostItem, Side, Social, TocItem } from "../vocabulary";

export type PictureCardProps = {
  title: string;
  /** One line under the title. */
  summary?: string;
  /** @deprecated Use `summary`. */
  dek?: string;
  meta?: string;
  tag?: string;
  /** The item's own picture; wins over `art`. */
  image?: Picture;
  art?: LineArtKind;
  href?: string;
  /** The title's heading level; default h3. */
  as?: HeadingLevel;
  /** md (default), lg for a pair of leads, xl for the one post a page starts with, row for a list. */
  size?: "md" | "lg" | "xl" | "row";
  /** split puts the picture beside the words from lg up. */
  layout?: "stack" | "split";
  /** Which side the picture sits on in a split or row. */
  picture?: Side;
  /** A "Read the post" line with an arrow. */
  more?: string;
  /** Loading for the image: "eager" for the first card on a page. */
  loading?: "lazy" | "eager";
};

export type PostHeaderProps = {
  title: string;
  /** The paragraph under the title. */
  lede?: string;
  date: DateInput;
  updated?: DateInput;
  readingTime?: string;
  minutes?: number;
  topic?: string;
  /** The topic's tone; default the site config's. A function is accepted for one release. */
  tone?: Tone | ((topic: string) => Tone | undefined);
  /** A topic's page; default the site config's. */
  topicHref?: (topic: string) => string;
  /** Default the site config's author; `false` shows none. */
  author?: Author | false;
  tags?: readonly { label: string; href?: string }[];
  /** The post's own image. Wins over `art`. */
  cover?: Picture;
  /** The post's line drawing, when it has no cover. */
  art?: LineArtKind;
  /** `narrow`: the reading column. `wide` (default for post pages): lined up with the header. */
  width?: "narrow" | "wide";
  /** Wide only: `rail` lines the text up with the body beside the contents rail; `start` starts it at the column's left edge. */
  align?: "rail" | "start";
  /** @deprecated Use `lede`. */
  summary?: string;
  /** @deprecated Use `width`. */
  layout?: "narrow" | "wide";
  /** @deprecated Ignored: a post's way back goes under the byline (PostArticle `back`). */
  back?: { label: string; href: string };
};

export type PostArticleProps = {
  post: PostItem;
  /** The post's absolute URL, for the share bar. */
  url: string;
  /** The contents rail. Default the legacy sections' titles. */
  toc?: readonly TocItem[];
  /** Default the site config's author; `false` shows no byline. */
  author?: Author | false;
  /** A tag's page; default the site config's. */
  tagHref?: (tag: string) => string;
  /** Phones: `inline` lists the sections above the body; `float` is a round button at the bottom left whose ring fills as the post is read. */
  contents?: "inline" | "float";
  /** The share bar under the body. */
  share?: boolean;
  /** The way back, under the byline: "All posts". */
  back?: Link;
  related?: readonly PostItem[];
  /** Default: the site's `strings.post.related`. */
  relatedTitle?: string;
  /** @deprecated Set `tone` on the post, or topic tones in the site config. */
  tone?: (topic: string) => Tone | undefined;
  /** @deprecated Write the body in the default slot. */
  intro?: string;
  /** @deprecated Write the body in the default slot. */
  tldr?: string;
  /** @deprecated Write the body in the default slot. Rendered only when the slot is empty. */
  sections?: readonly PostSection[];
  /** @deprecated The one line pulled out on an oxide card, after block `after` of the section `section`. */
  quote?: { text: string; section: string; after: number };
};

export type SiteHeadProps = {
  /** The <title>. Default: the site name. */
  title?: string;
  /** The meta description. Default: the site config's description. */
  description?: string;
  /** Absolute URL or path (used as given, not based). false drops the tag. Default: the page's own URL. */
  canonical?: string | false;
  /** @deprecated Use `canonical`. */
  url?: string;
  /** The X card: `summary`, or `summary_large_image` (the default). */
  card?: "summary" | "summary_large_image";
  /** @deprecated The site comes from the site config. A family id here only sets og:site_name. */
  site?: string;
  /** Icon pack links. Default: whatever the integration serves. */
  icons?: boolean;
  /** The X accounts for the card: `site` for the site, `creator` for the author ("@name" or a profile URL). */
  twitter?: HeadTwitter | false;
};

export type NavBarProps = {
  /** The one primary button; `on` picks the bar, the phone menu or both. Default: the site config's cta. false: none. */
  cta?: NavCta | false;
  /** A ghost button before the primary one. */
  secondary?: Link;
  /** The outline GitHub button. Default: the site config's github. false: none. */
  github?: string | false;
  /** Where the links sit: right after the wordmark, or at the end next to the buttons. */
  align?: "start" | "end";
  variant?: "bar" | "floating" | "centered";
  sticky?: boolean;
  /** The theme toggle. Default true; false when the deprecated `extra` slot is used, where pages put their own toggle. */
  toggle?: boolean;
  /** A strip above the header on a shader poster; closing it is remembered per text. */
  announcement?: { text: string; href: string; preset?: string } | null;
  /** The localStorage key that remembers a closed announcement. Default: `<site id>-announce-dismissed`. */
  announcementKey?: string;
  /** Default: the site config's wordmark. */
  wordmark?: string;
  /** The small line after the wordmark ("by Ada"). Default: the site config's maker. false: none. */
  maker?: string | false;
  /** The wordmark's link. Default: the site's home. */
  href?: string;
  /** @deprecated Use `wordmark`. */
  site?: string;
  /** @deprecated The header is always wide, to line up with the footer and wide sections. */
  size?: "default" | "wide";
  /** Classes for the inner row (bar and centered variants), merged over its own: `rowClass="h-16"` for a shorter header. */
  rowClass?: string;
};

export type SiteFooterProps = {
  /** The wordmark. Default: the site config's wordmark. */
  wordmark?: string;
  /** @deprecated Use `wordmark`. */
  site?: string;
  /** One sentence under the wordmark. Default: the site config's tagline. */
  lede?: string;
  /** @deprecated Use `lede`. */
  tagline?: string;
  /** Default: the site config's footer.columns. */
  columns?: readonly FooterColumn[];
  /** The signup in the intro. With a `page` it sends the address there (`?email=`); without one it subscribes in place. Default: the site config's newsletter. false: none. `true` is deprecated. */
  newsletter?: Newsletter | false | boolean;
  /** The line under the newsletter. Default: the newsletter's note. */
  note?: string;
  /** The feed offered beside the newsletter. Default: the newsletter's rss, then the site's RSS feed. false: none. */
  rss?: string | false;
  /** The maker line beside the wordmark in the calm footer. Default: the site config's maker. false: none. */
  maker?: string | false;
  /** The family row, from the site config's `family`. Default true (it shows only when the config has one). */
  family?: boolean;
  /** @deprecated Use `family`. */
  more?: boolean;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
  /** The giant name the footer signs off with. Default: the site config's signature. false: none. */
  signature?: string | false;
  /** A link at the end of the legal line, e.g. "Edit this page". */
  edit?: Link;
  /** The wordmark's link. Default: the site's home. */
  href?: string;
  /** @deprecated Use the `legal` slot. Default: the site config's legal line. */
  legal?: string;
  /** @deprecated Use `socials`. */
  github?: string;
  /** @deprecated Use `socials`. */
  x?: string;
  /** @deprecated The footer is always wide. */
  size?: "default" | "wide";
};

export type CalmFooterProps = Omit<SiteFooterProps, "variant" | "socials"> & {
  /** Default: the site config's socials. `{ label, href }` items still work (deprecated). */
  socials?: readonly (Social | { label: string; href: string })[];
};
