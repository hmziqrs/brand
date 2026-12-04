import type { CvData } from "../cv-page";
import type { AboutEssayData, ContactDirectData, PricingBilling, PricingCompareData, PricingFaqData, PricingHeroData, PricingTier, SiteHeadImage } from "../data";
import type { HeadPage, HeadTwitter } from "../head";
import type { Tone } from "../tones";
import type { Layout, Link, Width } from "../vocabulary";
import type { NavBarProps, SiteFooterProps } from "./components";

export type BigNumbersProps = {
  /** Each number and its label: `["12", "releases"]`. */
  items: readonly (readonly [value: string, label: string])[];
};

export type BulletsProps = {
  items: string[];
};

export type CheckListProps = {
  items: string[];
};

export type CvPageProps = {
  data: CvData;
};

export type HeroTitleProps = {
  /** "default" is the home page's `text-display`; "compact" a page title's `text-title`. */
  size?: "default" | "compact";
};

export type OutlineCardProps = {
  /** Makes the whole card a link. */
  href?: string;
};

export type LinkBarProps = {
  url: string;
  /** The button's words. Default: the site's `strings.share.copy`. */
  label?: string;
};

export type PricingCompareProps = {
  tiers: PricingTier[];
  compare: PricingCompareData;
  /** Index into the tier's lists. Every mode is rendered; the page's switch picks which shows. */
  mode?: number;
  href?: string;
  /** The id of the differences switch; give each table on a page its own. */
  id?: string;
};

export type SummaryBoxProps = {
  /** The box's name, with a ring before it: "TL;DR", "The short version". */
  label?: string;
};

export type ButtonLinkProps = {
  href: string;
};

export type ContainerProps = {
  /** "wide" lines up with the header and footer; "narrow" is the reading measure. Wins over `size`. */
  width?: "narrow" | "default" | "wide";
  /** Same as `width`. */
  size?: "narrow" | "default" | "wide";
};

export type HeroProps = {
  /** The h1. The `title` slot still works for one release. */
  title?: string;
  /** The part of the title in oxide; it must appear in the title. */
  accent?: string;
  /** The paragraph under the title. The `lede` slot still works for one release. */
  lede?: string;
  /** The hero rings' seed, beside the words from md up; default the site's id. `false` draws none. An `aside` slot takes their place. */
  rings?: string | false;
  asideSize?: "half" | "wide";
};

export type SearchBoxProps = {
  label: string;
  value?: string;
  name?: string;
};

export type TopicChipsProps = {
  items: readonly string[];
  value?: string;
  tone?: (item: string) => Tone | undefined;
};

export type PageIntroProps = {
  /** The page's h1. Nothing sits above it. */
  title?: string;
  /** The part of the title in oxide; it must appear in the title. */
  accent?: string;
  /** The paragraph under the title: counts, dates and versions go here, never above the title. */
  lede?: string;
  /** One small line under the lede ("Updated May 20, 2026"). */
  note?: string;
  /** "title" for a page (`text-title`, the default), "headline" for a long title people read. */
  size?: "title" | "headline";
};

export type FaqSectionProps = {
  kicker?: string;
  faq: PricingFaqData;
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

export type PricingCardProps = {
  /** The tier shown: its name, price, list and button. */
  tier: PricingTier;
  /** Index into the tier's lists. Every mode is rendered; the page's switch picks which shows. */
  mode?: number;
  href?: string;
};

export type HeroLedeProps = Record<never, never>;

export type HeroActionsProps = Record<never, never>;

export type HeroNotesProps = Record<never, never>;

export type HeroNoteProps = Record<never, never>;

export type EmptyNoteProps = Record<never, never>;

export type KickerProps = Record<never, never>;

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

export type BrandDevCheckProps = Record<never, never>;
