import type {
  BookStepsData,
  CatalogItem,
  CommitmentsData,
  PersonalSocialLink,
  PictureItem,
  ProjectRow,
  StepCard,
  Surface,
} from "../data.ts";
import type { LiveTileKind } from "../live.ts";
import type { LivePageLink, LivePageVariant } from "../live-pages.ts";
import type { Tone } from "../tones.ts";
import type { FooterColumn, Link, Social } from "../vocabulary.ts";
import type { SiteFooterProps } from "./components.ts";

export type AccentTitleProps = {
  title: string;
  accent?: string;
  as?: "h1" | "h2" | "h3" | "p";
};

export type BrandHeroProps = {
  title: string;
  accent?: string;
  lede: string;
  align?: "left" | "center";
  panel?: boolean;
  scrim?: boolean;
  titleClass?: string;
};

export type GlassBandProps = {
  preset?: string;
  align?: "left" | "right";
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
  wordmark?: string;
};

export type SectionHeadProps = {
  title: string;
  accent?: string;
  lede?: string;
  size?: "lg" | "md";
  layout?: "split" | "stack" | "center";
  as?: "h2" | "h3";
  id?: string;
  more?: Link;
  titleClass?: string;
};

export type DotFooterProps = {
  site: string;
  maker?: string;
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  status?: string;
  socials?: readonly (Social | { label: string; href: string })[];
  legal?: string;
  credit?: boolean;
};

export type GlyphFooterProps = {
  site: string;
  maker?: string;
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  hint?: string;
  socials?: readonly (Social | { label: string; href: string })[];
  legal?: string;
  credit?: boolean;
};

export type HatchFooterProps = {
  site: string;
  maker?: string;
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  contact?: { label: string; href: string };
  socials?: readonly (Social | { label: string; href: string })[];
  legal?: string;
  credit?: boolean;
};

export type HeatFooterProps = {
  site: string;
  maker?: string;
  href?: string;
  tagline: string;
  columns: readonly FooterColumn[];
  command?: string;
  status?: { label: string; href: string };
  socials?: readonly (Social | { label: string; href: string })[];
  legal?: string;
  credit?: boolean;
  aside?: string;
};

export type MaterialFooterProps = {
  site: string;
  maker?: string;
  href?: string;
  tagline: string;
  columns: FooterColumn[];
  cta?: { title: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } };
  status?: string;
  legal?: string;
  credit?: boolean;
  aside?: string;
  preset?: string;
};

export type VoxelFooterProps = {
  site: string;
  maker?: string;
  href?: string;
  tagline: string;
  columns: FooterColumn[];
  cta?: { title: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } };
  command?: string;
  legal?: string;
  credit?: boolean;
};

export type CalmFooterProps = Omit<SiteFooterProps, "variant" | "socials"> & {
  socials?: readonly (Social | { label: string; href: string })[];
};

export type BookStepsProps = {
  data: BookStepsData;
};

export type StepsSectionProps = {
  title: string;
  accent?: string;
  lede?: string;
  steps: StepCard[];
};

export type CatalogSectionProps = {
  title: string;
  accent?: string;
  tags?: { label: string; tone?: Tone }[];
  lede?: string;
  items: CatalogItem[];
  picked?: string;
};

export type SurfaceBentoProps = {
  title: string;
  accent?: string;
  lede?: string;
  size?: "lg" | "md";
  surfaces: Surface[];
  card?: { status?: string; title: string; body?: string; seed?: string };
  href?: string;
};

export type ProjectsSectionProps = {
  title: string;
  accent?: string;
  lede?: string;
  projects: ProjectRow[];
  href?: string;
};

export type CommitmentCardsProps = {
  data: CommitmentsData;
  accent?: boolean;
};

export type PersonalHeroProps = {
  name: string;
  treatment?: "plain" | "dot";
  role: string;
  line: string;
  socials?: readonly PersonalSocialLink[];
};

export type PictureSectionProps = {
  title: string;
  accent?: string;
  lede?: string;
  items: readonly PictureItem[];
  href?: string;
  filter?: string;
};

export type NewsletterBandProps = {
  title?: string;
  lede?: string;
  form?: boolean;
  subscribe?: Link | false;
  rss?: Link | false;
};
