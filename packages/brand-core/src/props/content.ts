import type { ChangeRelease, ChangeSpots } from "../changelog";
import type { ChangeKind, ChannelData, InstallCommand, PostSection, ReleasePictureInfo, TopicTone } from "../data";
import type { DocsBlock, DocsMenuGroup, DocsSiteData } from "../docs-reference";
import type { FaqPageData } from "../faq-search";
import type { LegalDoc, LegalDocument } from "../legal-page";
import type { LineArtKind } from "../motion/line-art";
import type { NotFoundPageData } from "../not-found-page";
import type { RichBlock } from "../rich-blocks";
import type { SocialPlatform } from "../social";
import type { Tone } from "../tones";
import type { Author, DateInput, HeadingLevel, Link, Picture, PostItem, TocItem, TopicShelf } from "../vocabulary";
import type { NewsletterBandProps } from "./sections";

export type BylineProps = {
  /** Default the site config's author. */
  author?: Author;
  /** The words over the name; default the site's `strings.post.writtenBy` ("Written by"). */
  label?: string;
  /** Show the author's socials. */
  socials?: boolean;
  /** @deprecated Use `author`. */
  name?: string;
  /** @deprecated Use `author.symbol`. */
  symbol?: string;
  /** @deprecated Use `author.socials`. */
  links?: readonly { label: string; href: string }[];
};

export type DocsBlocksProps = {
  blocks: DocsBlock[];
  prefix: string;
  html: (s: string) => string;
  codeClass?: string;
};

export type DocsPagerProps = {
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
};

export type DocsReferenceProps = {
  site: DocsSiteData;
  /** Links between pages are `<here>#~<key>`. */
  here?: string;
  prefix?: string;
  /** Sticky header height above the docs; the menu and rail sit under it. */
  offset?: number;
};

export type DocsTitleProps = {
  title: string;
  lede?: string;
  /** The sections this page sits in: ["Docs", "Getting Started"]. Shown under the title (nothing sits above a page's h1). */
  trail?: string[];
  seed?: string;
  thin?: boolean;
};

export type FaqPageProps = {
  data: FaqPageData;
};

export type LegalPageProps = {
  /** One or more documents. With more than one, a row of buttons under the title switches between them. */
  docs: LegalDoc[];
};

export type MagazineIndexProps = {
  /** The title of the post to start with, as a split lead under the title. */
  lead?: string;
  topics: readonly string[];
  title: string;
  /** Must appear in the title. */
  accent?: string;
  lede?: string;
};

export type PullQuoteProps = {
  variant?: "margin" | "left" | "ring" | "signed" | "tldr" | "oxide";
  /** The quote repeats a line from the text, so screen readers skip it. */
  repeated?: boolean;
  /** For `signed` and `tldr`: who said it, e.g. "the lab's README". For `oxide`: the caption, From this post when left out. */
  sign?: string;
};

export type ReleaseHeadProps = {
  /** h3 inside a timeline item; h2 for the latest release, on its own. */
  level?: 2 | 3;
  /** Written out ("Nov 3, 2026") in a `<time>`. */
  longDate?: boolean;
};

export type ReleasePictureProps = {
  tag: string;
  caption: string;
  /** A line drawing that fills a 16:10 frame. */
  drawing?: boolean;
};

export type RichBlocksProps = {
  blocks: readonly RichBlock[];
};

export type LegalSectionProps = {
  /** The section's number in the document, 1-based, written 01, 02… in oxide. */
  n: number;
  title: string;
  /** Put before the title's slug in the heading's id ("privacy-scope"). "" leaves the slug bare. */
  prefix?: string;
  /** The heading's id in full, in place of the prefix and slug. */
  headingId?: string;
};

export type DocsNavProps = {
  menu: DocsMenuGroup[];
  current: string;
  go: (key: string) => string;
  query?: string;
};

export type DocsSearchProps = {
  label?: string;
};

export type NotFoundPageProps = {
  /** The page's words. Only `title` and `lede` are required; every other part shows when given. */
  data: NotFoundPageData;
  /** Beside the words: the status drawn in dots (the default), the site's rings, or nothing. */
  art?: "dots" | "rings" | false;
  /** What the rings are drawn from (`art="rings"`); default the site's id. */
  seed?: string;
};

export type PastReleasesProps = {
  release: ChangeRelease;
  /** Folded to its first change; off shows every change, grouped by kind. */
  fold?: boolean;
  level?: 2 | 3;
  /** The date written out ("Nov 3, 2026"). */
  longDate?: boolean;
  spots?: ChangeSpots;
  full?: ChangeRelease;
};

export type PostCardProps = {
  post: PostItem;
  featured?: boolean;
  /** The title's heading level; default h2. */
  as?: HeadingLevel;
  /** The link's words; default the site's `strings.post.read` ("Read the post"). */
  more?: string;
  /** @deprecated Set `tone` on the post, or topic tones in the site config. */
  tone?: TopicTone;
};

export type PostContentsProps = {
  items: readonly TocItem[];
  variant?: "inline" | "float" | "left" | "right" | "rail";
  /** Default: the site's `strings.post.contents`. */
  label?: string;
  /** 01, 02… in oxide instead of the rings, for numbered documents. */
  numbered?: boolean;
  /** `float`: the corner it sits in. */
  side?: "left" | "right";
  /** `float`: the element whose reading fills the button's ring. The button steps aside while it is off screen. */
  progress?: string;
};

export type PostMetaProps = {
  post: PostItem;
  /** A topic's page; default the site config's. */
  topicHref?: (topic: string) => string;
  /** Link the topic Tag. Off inside a card that is itself a link. */
  link?: boolean;
  /** @deprecated Set `tone` on the post, or topic tones in the site config. */
  tone?: TopicTone;
};

export type ReleaseNotesProps = {
  release: ChangeRelease;
  variant?: "grouped" | "tagged" | "columns" | "tabs" | "summary";
  spots?: ChangeSpots;
  /** Unfiltered release, so filtered changes keep their spot. */
  full?: ChangeRelease;
};

export type ReleaseTimelineProps = {
  releases: ChangeRelease[];
  /** How many releases from the top to leave out (shown elsewhere). */
  skip?: number;
  /** A line down the side that fills as you read, with a node per release. */
  rail?: boolean;
  /** The version whose node is filled. */
  latest?: string;
};

export type ReleaseDeskProps = {
  /** Newest first. */
  releases: ChangeRelease[];
  title: string;
  accent?: string;
  lede: string;
  preset?: string;
  windowTitle: string;
  /** `[value, label]`. */
  numbers?: [string, string][];
  filters?: boolean;
  /** How many releases stay open; the rest fold to their first change. */
  open?: number;
  spots?: ChangeSpots;
  links?: Link[];
  search?: string;
  /** The "Latest v1.2 · Nov 3, 2026" line under the hero's lede. Default true. */
  latest?: boolean;
};

export type ReleaseFiltersProps = {
  releases: ChangeRelease[];
  /** The picked kind, the strings' "All" (topics.all) for every kind. */
  kind?: string;
  query?: string;
  folds?: number;
  open?: boolean;
  /** The search box's label. Default: the site's `strings.changelog.search`. */
  search?: string;
};

export type KindTagProps = {
  /** A Keep a Changelog kind (Added, Changed, Deprecated, Removed, Fixed, Security) or the kit's own; each keeps one color everywhere. */
  kind: ChangeKind;
  count?: number;
  /** Overrides the kind's color. */
  tone?: Tone;
};

export type ContactChannelsProps = {
	/** One line under the channels, with a ring. */
	note?: string;
	variant?: "list" | "cards";
	cols?: 2 | 4;
	channels: ChannelData[];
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
  /** `frame` (default): the cover in a rounded frame in the column. `band`: full width, drifting while it travels up, then pinned under the nav as a strip. */
  coverMode?: "frame" | "band";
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
  /** The header's width, alignment and cover mode; default wide, on the rail, framed. */
  header?: { width?: "narrow" | "wide"; align?: "rail" | "start"; coverMode?: "frame" | "band" };
  /** The newsletter band at the end; default on when the site config has a newsletter. An object keeps it on and passes its props. */
  newsletter?: boolean | NewsletterBandProps;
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

export type PostListProps = {
  /** The posts, newest first. */
  posts: readonly PostItem[];
  /** `cards` (default), `list`, `archive`, `rows` or `pictures`. */
  variant?: "cards" | "list" | "archive" | "rows" | "pictures";
  /** What an empty list says. Default: the site's `strings.post.empty`. */
  empty?: string;
  /** Pictures: the first post as a wide lead beside its picture. */
  lead?: boolean;
  /** Pictures: how many columns from lg up. */
  columns?: 2 | 3;
  /** Pictures: the cards' heading level; default h3. */
  as?: HeadingLevel;
  /** Cards: every post can be the featured one, for a search or filter to pick. */
  promote?: boolean;
  /** @deprecated Set `tone` on the post, or topic tones in the site config. */
  tone?: TopicTone;
};

export type BlogIndexProps = {
  /** Newest first. */
  posts: readonly PostItem[];
  topics: readonly string[];
  /** The page's h1; the `title` slot still works. */
  title?: string;
  /** The paragraph under the title; the `lede` slot still works. */
  lede?: string;
  /** The search field's label. Default: the site's `strings.topics.search`. */
  search?: string;
  /** @deprecated Set `tone` on the post, or topic tones in the site config. */
  tone?: TopicTone;
};

export type ShareBarProps = {
  /** The page's absolute URL. */
  url: string;
  title: string;
  variant?: "bar" | "tiles" | "rings" | "sentence";
  /** The X handle to credit; default the site's X handle. */
  via?: string;
  /** Default: the site's `strings.share.label`. */
  label?: string;
  /** The words before the networks in the bar. Default: the site's `strings.share.more`. */
  more?: string;
  /** `text` (the default) or `brand`: the color the logos take on hover. */
  hover?: "text" | "brand";
  /** Which networks, in order; default core's share order. Platforms with no share link are skipped. */
  networks?: readonly SocialPlatform[];
};

export type TopicCardsProps = {
  items: readonly TopicShelf[];
  /** Link each card to its topic's page instead of filtering. */
  href?: (topic: string) => string;
  /** md (default) or sm, a shorter card. */
  size?: "md" | "sm";
  /** The topic picked now (filter mode). */
  value?: string;
  /** The value a cleared pick sends. Default: the site's `strings.topics.all`. */
  all?: string;
  /** @deprecated Set `tone` on the item, or topic tones in the site config. */
  tone?: TopicTone;
};

export type ReleaseTimelinePageProps = {
  /** Newest first. */
  releases: ChangeRelease[];
  /** The page's h1. Leave it out with `bare`. */
  title?: string;
  accent?: string;
  lede?: string;
  /** `[value, label]`. */
  numbers?: [string, string][];
  filters?: boolean;
  /** How many releases stay open; the rest fold to their first change. */
  open?: number;
  spots?: ChangeSpots;
  pictures?: Record<string, ReleasePictureInfo>;
  links?: Link[];
  search?: string;
  /** The "Latest v1.2 · Nov 3, 2026" line under the lede. Default true. */
  latest?: boolean;
  /** Only the numbers, filters and timeline, with no title or Section of its own: for a page that has its own (SitePage). */
  bare?: boolean;
};

export type LegalDocumentProps = {
  /** The document: title, when it changed, the short version, its sections and closing lines. */
  doc: LegalDocument;
  /** The paragraph under the title (the page's description). The document's own `doc.lede` is the short version box. */
  lede?: string;
  /** The line under the title; default the site's `strings.legal.updated` ("Last updated") and the date. */
  note?: string;
};

export type ChecksProps = {
	items: string[];
};

export type InstallBlockProps = {
	commands: readonly InstallCommand[];
	items: string[];
};
