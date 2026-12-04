import type { BookStepsData, CatalogItem, CommitmentsData, PersonalSocialLink, PictureItem, ProjectRow, StepCard, Surface } from "../data";
import type { LiveTileKind } from "../live";
import type { LivePageLink, LivePageVariant } from "../live-pages";
import type { Tone } from "../tones";
import type { FooterColumn, Link, Social } from "../vocabulary";
import type { SiteFooterProps } from "./components";

export type AccentTitleProps = {
  title: string;
  /** Must appear in the title. */
  accent?: string;
  /** The element: h1 for a page's title (the default), h2/h3 under it, p for a title that isn't a heading. */
  as?: "h1" | "h2" | "h3" | "p";
};

export type BrandHeroProps = {
  title: string;
  accent?: string;
  lede: string;
  align?: "left" | "center";
  panel?: boolean;
  /** On with `panel`. */
  scrim?: boolean;
  titleClass?: string;
};

export type GlassBandProps = {
  preset?: string;
  align?: "left" | "right";
  kicker?: string;
  title?: string;
  lede?: string;
  points?: string[];
};

export type LiveDemoProps = {
  kind?: LiveTileKind;
  placement?: "all" | "activity" | "notification" | "widget";
  autoplay?: boolean;
};

export type ProductHeroProps = {
  title: string;
  accent?: string;
  lede: string;
  install?: string;
  installLabel?: string;
  layout?: "split" | "centered";
};

export type LivePagesProps = {
  variant?: LivePageVariant;
  autoplay?: boolean;
  links?: readonly LivePageLink[];
  /** The header's wordmark. Default: the site config's. */
  wordmark?: string;
};

export type SectionHeadProps = {
  /** A short line over the h2 in oxide. Only a section's h2 has one, never a page's h1. */
  kicker?: string;
  title: string;
  /** Must appear in the title. */
  accent?: string;
  /** One sentence under the title, muted. */
  lede?: string;
  /** lg is a section h2 (`text-section`); md a smaller one. */
  size?: "lg" | "md";
  layout?: "split" | "stack" | "center";
  /** Defaults: h2 for lg, h3 for md. */
  as?: "h2" | "h3";
  /** The heading's id, so a section can point `aria-labelledby` at it. */
  id?: string;
  /** An arrow link in the aside ("All posts"). */
  more?: Link;
  titleClass?: string;
};

export type DotFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  status?: string;
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type GlyphFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  eyebrow?: string;
  hint?: string;
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type HatchFooterProps = {
  /** Lowercase letters, digits, - . > _ and ■. */
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  contact?: { label: string; href: string };
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type HeatFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  command?: string;
  status?: { label: string; href: string };
  /** Social links: core `Social`s (`{ platform, href }`), or `{ label, href }` with the platform read from the label or the URL. */
  socials?: readonly (Social | { label: string; href: string })[];
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
  aside?: string;
};

export type MaterialFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: FooterColumn[];
  cta?: { title: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } };
  status?: string;
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
  aside?: string;
  preset?: string;
};

export type VoxelFooterProps = {
  site: string;
  /** After the wordmark in small type: "by Acme". */
  maker?: string;
  /** The wordmark's link. Defaults to the site's home page. */
  href?: string;
  tagline: string;
  columns: FooterColumn[];
  eyebrow?: string;
  cta?: { title: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } };
  command?: string;
  /** The legal line. Defaults to the site config's, with the year worked out at build time. */
  legal?: string;
  /** The kit's credit line after the legal text, from the site config's `credit`. `false` hides it here. */
  credit?: boolean;
};

export type CalmFooterProps = Omit<SiteFooterProps, "variant" | "socials"> & {
  /** Default: the site config's socials. `{ label, href }` items still work (deprecated). */
  socials?: readonly (Social | { label: string; href: string })[];
};

export type BookStepsProps = {
  data: BookStepsData;
};

export type StepsSectionProps = {
	kicker?: string;
	title: string;
	accent?: string;
	lede?: string;
	steps: StepCard[];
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

export type ProjectsSectionProps = {
	kicker?: string;
	title: string;
	accent?: string;
	lede?: string;
	projects: ProjectRow[];
	href?: string;
};

export type CommitmentCardsProps = {
	data: CommitmentsData;
};

export type PersonalHeroProps = {
  name: string;
  treatment?: "plain" | "dot";
  role: string;
  line: string;
  /** The profile links, each with its name and address; a kit draws the icon. Default: none. */
  socials?: readonly PersonalSocialLink[];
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
