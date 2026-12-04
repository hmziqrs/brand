import type { ChangeRelease, ChangeSpots } from "../changelog";
import type { AboutEssayData, AuthProvider, BookStepsData, BookTone, CatalogItem, ChangeKind, ChannelData, CodeLanguage, CommandPaletteGroup, CommitmentsData, ContactDirectData, Crumb, DropItem, ExperienceRole, FlowStepData, InstallCommand, LineTab, NewsletterMessage, NotificationItem, PersonLink, PersonalSocialLink, PictureItem, PostSection, PricingBilling, PricingCompareData, PricingFaqData, PricingHeroData, PricingTier, ProjectRow, ReleaseInstaller, ReleasePictureInfo, ReleaseStep, RowActionItem, SiteHeadImage, StepCard, Surface, TerminalLineData, ThreadComment, TopicTone } from "../data";
import type { DonateOption } from "../donate/chains";
import type { HeadPage, HeadTwitter } from "../head";
import type { LegalDocument } from "../legal-page";
import type { LineArtKind } from "../motion/line-art";
import type { ShaderRecipe } from "../shaders/catalog";
import type { SocialPlatform } from "../social";
import type { ThemeMode } from "../theme";
import type { Tone } from "../tones";
import type { Author, DateInput, FooterColumn, HeadingLevel, Layout, Link, NavCta, NavItem, Newsletter, Picture, PostItem, Social, TocItem, TopicShelf, Width } from "../vocabulary";

export type AppPageHeaderProps = {
  title: string;
  description?: string;
  /** The last crumb is the current page, with no href. */
  breadcrumbs?: Crumb[];
  back?: { label: string; href: string };
  tabs?: { label: string; href: string; count?: number }[];
  currentPath?: string;
  tabsLabel?: string;
};

export type BookStepsProps = {
  data: BookStepsData;
};

export type CodeLinesProps = {
  code: string;
  /** Default "rust". */
  lang?: CodeLanguage;
};

export type ExperienceRailProps = {
  kicker?: string;
  roles: ExperienceRole[];
};

export type FaqSectionProps = {
  kicker?: string;
  faq: PricingFaqData;
};

export type KindTagProps = {
  /** A Keep a Changelog kind (Added, Changed, Deprecated, Removed, Fixed, Security) or the kit's own; each keeps one color everywhere. */
  kind: ChangeKind;
  count?: number;
  /** Overrides the kind's color. */
  tone?: Tone;
};

export type RowActionsProps = {
  label: string;
  items: RowActionItem[];
};

export type TerminalLineProps = {
  line: TerminalLineData;
  wrap?: boolean;
};

export type StepCardsProps = {
	steps: StepCard[];
};

export type StepsSectionProps = {
	kicker?: string;
	title: string;
	accent?: string;
	lede?: string;
	steps: StepCard[];
};

export type CatalogCardProps = {
	item: CatalogItem;
	picked?: boolean;
};

export type CatalogSectionProps = {
	title: string;
	/** Must appear in the title. */
	accent?: string;
	tags?: { label: string; tone?: Tone }[];
	lede?: string;
	items: CatalogItem[];
	/** The id of the picked item. */
	picked?: string;
};

export type SurfaceBentoProps = {
	kicker?: string;
	title: string;
	accent?: string;
	lede?: string;
	size?: "lg" | "md";
	/** Exactly four, in order: the tall one, the wide one, then two small ones. */
	surfaces: Surface[];
	card?: { status?: string; title: string; body?: string; seed?: string };
	href?: string;
};

export type ProjectRowsProps = {
	projects: ProjectRow[];
	href?: string;
	explore?: string;
	label?: string;
};

export type ProjectsSectionProps = {
	kicker?: string;
	title: string;
	accent?: string;
	lede?: string;
	projects: ProjectRow[];
	href?: string;
};

export type ReleaseLoopProps = {
	/** The version the loop starts on; each lap adds one to its last number. */
	version?: string;
	label?: string;
	listLabel?: string;
	steps?: ReleaseStep[];
	installers?: ReleaseInstaller[];
};

export type ContactChannelsProps = {
	/** One line under the channels, with a ring. */
	note?: string;
	variant?: "list" | "cards";
	cols?: 2 | 4;
	channels: ChannelData[];
};

export type ContactDirectProps = {
	data: ContactDirectData;
	/** The person's two-letter mark. Default: the site config's author symbol; `false` shows no mark. */
	symbol?: string | false;
};

export type AboutEssayProps = {
	data: AboutEssayData;
	href?: string;
};

export type CommitmentCardsProps = {
	data: CommitmentsData;
};

/** The footer's social row, one link per profile. */
export type FooterSocialsProps = {
  /** The profiles to link. Default: the site config's socials. */
  socials?: readonly Social[];
  /** @deprecated Use `socials`. The platform comes from the label or the URL. */
  links?: readonly { label: string; href: string }[];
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
  /** The footer's arrangement. Default: the site config's footer.variant. */
  variant?: "calm" | "columns" | "simple" | "minimal";
  /** The social links. Default: the site config's socials. */
  socials?: readonly Social[];
  /** @deprecated Use `socials`. */
  github?: string;
  /** @deprecated Use `socials`. */
  x?: string;
  /** @deprecated The footer is always wide. */
  size?: "default" | "wide";
};

export type PersonalHeroProps = {
  name: string;
  treatment?: "plain" | "dot";
  role: string;
  line: string;
  /** The profile links, each with its name and address; a kit draws the icon. Default: none. */
  socials?: readonly PersonalSocialLink[];
};

export type SiteHeadProps = Omit<HeadPage, "title" | "description" | "canonical" | "image" | "xImage" | "card" | "twitter"> & {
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
  /** The share image: a path, a picture with its alt and size, or false for none. Default: the site config's og.image. A plain string is deprecated (sized 1200×630). */
  image?: SiteHeadImage | string | false;
  /** The X card image. Default: `image`, then the site config's og.xImage. false: none. */
  xImage?: SiteHeadImage | string | false;
  /** Render the theme runtime (ThemeInit). Default true. */
  theme?: boolean;
  /** The page's pathname as served, base included. Default: this page's path (Astro); the Svelte kit has no URL, so pass it when there is no canonical. */
  pathname?: string;
  /** The base the site is served under, e.g. "/blog/". Default: the integration's base (Astro); "/" in the Svelte kit. */
  base?: string;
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
  /** Default: the site config's nav. Hrefs given here are used as they are. */
  links?: readonly NavItem[];
  /** The page's path, for the current link. Default: this page's URL (Astro). The Svelte kit has no URL: unset, only `current` marks a link. */
  currentPath?: string;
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

export type PictureGridProps = {
  /** The cards, in order; the filter groups come from their `group`. */
  items: readonly PictureItem[];
  href?: string;
  /** The pills' label for screen readers ("Where it runs"); set it to show the pills. */
  filter?: string;
  all?: string;
};

export type PictureSectionProps = {
  kicker?: string;
  title: string;
  accent?: string;
  lede?: string;
  /** The cards, through PictureGrid. */
  items: readonly PictureItem[];
  href?: string;
  filter?: string;
};

export type ProseProps = {
  /** `post` for articles, `page` for docs and legal text, `compact` (the default) for text inside a page. */
  size?: "post" | "page" | "compact";
  /** A copy button on every code block that has none. */
  copy?: boolean;
};

export type SectionProps = {
  /** "wide" lines up with the header and footer (the default); "narrow" is the reading measure. */
  width?: Width;
  /** A full-width band: "orange" for the closing call to action (band arcs on the right, one per page), "gray" for numbers or cards. */
  band?: "orange" | "gray";
  /** The section's h2, through SectionHead. */
  title?: string;
  /** The part of the title in oxide. */
  accent?: string;
  /** A short line over the h2. */
  kicker?: string;
  lede?: string;
  /** How the head sits: title and lede side by side ("split"), stacked or centered. */
  layout?: Layout;
  /** An arrow link in the head's aside. */
  more?: Link;
  /** A thin line over the section's content. */
  rule?: boolean;
};

export type BackLinkProps = {
  href: string;
  /** What the link goes back to: "All posts", "Back to the blog". Default: the site's `strings.back` ("Back"). */
  label?: string;
};

export type NewsletterFormProps = {
  /** inline: field and button in a row, the label for screen readers only. stacked: a visible label over the field. */
  variant?: "inline" | "stacked";
  /** Where and how to subscribe. Default: the site config's newsletter. */
  config?: Newsletter;
  /** The field's label. */
  label?: string;
  /** The button's words. */
  submit?: string;
  /** The address to start with. */
  value?: string;
  /** Fill the field from the page's `?email=` on load (the footer's short form sends it). */
  prefill?: boolean;
  /** Prefix for the element ids. */
  uid?: string;
  /** Replace any message. `{time}` in "busy" is the time left. */
  messages?: Partial<Record<NewsletterMessage, string>>;
  /** False leaves out the note under the form (the config's `note` and the `note` slot): for a card that already says it. */
  note?: boolean;
  /** Seconds to wait after a 429 that names no wait. Default: the config's `retryAfter`, else 600 (10 minutes). */
  retryAfter?: number;
};

export type NewsletterBandProps = {
  /** Default: the site's `strings.newsletter.title`. */
  title?: string;
  lede?: string;
  /** An email field that signs up right here, from the site's newsletter config, in place of the Subscribe button. */
  form?: boolean;
  /** The main button; default the site's `strings.newsletter.submit` ("Subscribe") to its newsletter page. `false` hides it. */
  subscribe?: Link | false;
  /** The outline button; default the site's `strings.newsletter.rss` ("RSS") to its feed. `false` hides it. */
  rss?: Link | false;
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

export type SkeletonSettingsProps = {
  /** A row count, or one descriptor per row (its description lines). */
  rows?: number | { description?: [number, number] }[];
  /** [lines below sm, lines from lg]. */
  description?: [number, number];
  orientation?: "vertical" | "horizontal";
  control?: "field" | "switch" | "button";
  footer?: boolean;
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

export type ConsentBannerProps = {
  /** What the visitor can allow besides the essentials. */
  kinds?: readonly { id: string; label: string; body: string }[];
  /** The cookie or privacy policy, linked after the lede. */
  policy?: string;
  /** The heading; default the site config's `strings.consent.title` ("Cookies"). `false` leaves it out and the lede names the banner. */
  title?: string | false;
  lede?: string;
  /** The button words, each optional. */
  labels?: { decline?: string; accept?: string; choose?: string; save?: string; back?: string };
  /** card sits in a corner; bar runs along the bottom. */
  variant?: "card" | "bar";
  /** Fixed over the page. False leaves it in the flow (a gallery, a settings page). */
  floating?: boolean;
  /** The localStorage key for the choices. */
  storageKey?: string;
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

export type PricingPageProps = {
  hero: PricingHeroData;
  billing: PricingBilling;
  example?: string;
  tiers: PricingTier[];
  compare: PricingCompareData;
  faq: PricingFaqData;
  href?: string;
  /** The billing mode shown, an index into the options; bind it (Svelte) to keep it. */
  mode?: number;
  /** Names the differences switch, `${id}-only`; give each pricing page on a page its own. */
  id?: string;
};

export type ConfirmActionProps = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "destructive" | "default";
  /** The reader must type this exactly to enable the confirm button. */
  confirmText?: string;
  successMessage?: string;
  /** Starts open. Svelte binds it; Astro opens the dialog on first render. */
  open?: boolean;
};

export type BulkActionBarProps = {
  count: number;
  total?: number;
  /** Every selectable id behind `total`. Without it, "Select all N" selects only the rendered rows. */
  allIds?: readonly string[];
};

export type BookProps = {
  title: string;
  eyebrow?: string;
  note?: string;
  tone?: BookTone;
  /** The thickness, as a share of the book's width. */
  depth?: number;
  /** How it sits with the pointer away: turned this many degrees down, then across. */
  rest?: [number, number];
  /** Appended to the title in the button's aria-label. */
  label?: string;
  /** Turned over, so the back faces the reader. Svelte binds it; Astro sets the first state. */
  turned?: boolean;
};

export type UserMenuProps = {
  user: { name: string; email: string; avatarUrl?: string };
  theme?: ThemeMode;
  /** Adds a Theme submenu. Picking a theme sets the site theme and reports it. */
  themeChoice?: boolean;
};

export type ShaderMaterialProps = {
  preset?: string;
  recipe?: ShaderRecipe;
  animated?: boolean;
  time?: number;
  output?: 0 | 1 | 2 | 3;
  quality?: number;
  compare?: number;
  controls?: boolean;
  rendering?: "image" | "live";
  poster?: string;
  posterSrcset?: string;
  sizes?: string;
  loading?: "eager" | "lazy";
  fetchpriority?: "high" | "low" | "auto";
  opacity?: number;
  transparent?: boolean;
  blend?: "normal" | "multiply" | "screen";
  /** Other presets this element may switch to at run time (a changed `data-preset`), so their posters ship too. */
  posters?: readonly string[];
};

export type PricingCardProps = {
  /** The tier shown: its name, price, list and button. */
  tier: PricingTier;
  /** Index into the tier's lists. Every mode is rendered; the page's switch picks which shows. */
  mode?: number;
  href?: string;
};

export type BandArcsProps = Record<never, never>;

export type InlineCodeProps = Record<never, never>;

export type QuestionsProps = Record<never, never>;

export type HeroLedeProps = Record<never, never>;

export type HeroActionsProps = Record<never, never>;

export type HeroNotesProps = Record<never, never>;

export type HeroNoteProps = Record<never, never>;

export type EmptyNoteProps = Record<never, never>;

export type KickerProps = Record<never, never>;

export type RingFieldProps = Record<never, never>;

export type ProviderButtonsProps = {
  providers: AuthProvider[];
};

export type PasswordInputProps = {
  /** The field's text. Svelte binds it both ways; Astro renders it as the starting value. */
  value?: string;
};

export type ThemeToggleProps = {
  /** The button's name for screen readers. aria-pressed says whether dark is on. Default: the site's strings.theme.toggle. */
  label?: string;
};

export type ThemeInitProps = {
  /** The mode when nothing is stored. Default: the site config's theme.default. */
  fallback?: ThemeMode;
  /** The localStorage key. Default: the site config's theme.storageKey. */
  key?: string;
};

export type SocialIconProps = {
  platform: SocialPlatform;
  /** A name for screen readers when the glyph stands alone. A written name needs none. */
  label?: string;
};

export type ThemedImageProps = {
  /** The picture. `lineArt` marks a drawing made for dark pages: it inverts on light ones. */
  image: Picture;
  loading?: "lazy" | "eager";
  fetchpriority?: "high" | "low" | "auto";
  sizes?: string;
  /** Overrides the picture's own width. */
  width?: number;
  /** Overrides the picture's own height. */
  height?: number;
};

export type FlowStepsProps = {
  steps: FlowStepData[];
};

export type LegalDocumentProps = {
  /** The document: title, when it changed, the short version, its sections and closing lines. */
  doc: LegalDocument;
  /** The paragraph under the title (the page's description). The document's own `doc.lede` is the short version box. */
  lede?: string;
  /** The line under the title; default the site's `strings.legal.updated` ("Last updated") and the date. */
  note?: string;
};
export type FileDropProps = {
	label?: string;
	accept?: string;
	/** Display text only; files are not checked against it. */
	hint?: string;
	multiple?: boolean;
	items?: DropItem[];
};

export type CommentThreadProps = {
	comments: ThreadComment[];
	label?: string;
};

export type NotificationListProps = {
	items: NotificationItem[];
	label?: string;
};

export type LineTabsProps = {
	tabs: LineTab[];
	value?: string;
	label: string;
};

export type ChecksProps = {
	items: string[];
};

export type InstallBlockProps = {
	commands: readonly InstallCommand[];
	items: string[];
};

export type CryptoDonateProps = {
  options: readonly DonateOption[];
  variant?: "panel" | "compact" | "rows" | "band";
  coin?: string;
  /** Ignored when the coin is not on this chain. */
  chain?: string;
  kicker?: string;
  title?: string;
  intro?: string;
  note?: string;
};

export type CommandPaletteProps = {
  groups: CommandPaletteGroup[];
  open?: boolean;
  /** Opens with ⌘K / Ctrl+K; `false` renders the palette inline. */
  modal?: boolean;
  placeholder?: string;
};

export type SitePageProps = {
  /** The page's h1, first on the page: nothing sits above it. */
  title: string;
  /** The part of the title in oxide. */
  accent?: string;
  /** The paragraph under the title. */
  lede?: string;
  /** One small line under the lede ("Updated May 20, 2026"). */
  note?: string;
  size?: "title" | "headline";
  /** "stack": the words, then the body. "split": the words and body on the left, the aside on the right from lg up (a contact page). */
  layout?: "stack" | "split";
  /** A link back, at the end of the body over a line. */
  back?: Link;
};

export type SiteLayoutProps = {
  /** The page's head: title, description, image and the rest of SiteHead's props. */
  head: SiteHeadProps;
  /** The page's path, for the current nav link. Default: this page's URL (Astro). Svelte has no URL to read, so pass it or no link is current. */
  path?: string;
  /** Space between sections: landing (the most), page (inner pages), flush (none: the page sets it). */
  rhythm?: "landing" | "page" | "flush";
  /** NavBar props over the site config. false: no header. */
  nav?: Partial<NavBarProps> | false;
  /** SiteFooter props over the site config. false: no footer. */
  footer?: Partial<SiteFooterProps> | false;
  /** @deprecated Use `nav.wordmark`. */
  site?: string;
  /** @deprecated Use `nav.maker`. */
  maker?: string;
  /** @deprecated Use `rhythm`. */
  layout?: "landing" | "page";
  /** @deprecated Classes for <main>; prefer `rhythm`. */
  mainClassName?: string;
};

export type MaterialCardProps = {
  title: string;
  /** Shader preset id; omit to pick one from `seed` or the title. */
  preset?: string;
  seed?: string;
  eyebrow?: string;
  /** Makes the card a link; hover changes only color and underline. */
  href?: string;
  named?: boolean;
  /** Live shader with a pause control; still image otherwise. */
  animated?: boolean;
  sizes?: string;
};

export type MaterialStageProps = {
  preset?: string;
  seed?: string;
  window?: "solid" | "none";
  /** Shows a title bar; omit for none. */
  title?: string;
  padding?: "sm" | "md" | "lg";
  named?: boolean;
  animated?: boolean;
  sizes?: string;
};

export type BentoProps = Record<never, never>;

export type RollingNumberProps = {
  value: number;
  /** Intl.NumberFormat options, e.g. { style: "currency", currency: "USD" }. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
};

export type PersonCardProps = {
  name: string;
  role: string;
  bio?: string;
  src?: string;
  links?: PersonLink[];
  variant?: "card" | "row";
};

export type BrandDevCheckProps = Record<never, never>;
