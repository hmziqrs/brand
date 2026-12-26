import type {
  BookStepsData,
  CatalogItem,
  CommitmentsData,
  PersonalSocialLink,
  PictureItem,
  ProjectRow,
  ServiceSection,
  StepCard,
  Surface,
  TestimonialItem,
} from "../data.ts";
import type { Tone } from "../tones.ts";
import type { Link, Newsletter } from "../vocabulary.ts";
import type { FooterFamilyProps } from "./components.ts";
import type { ContainerSize } from "../recipes.ts";

export type AccentTitleProps = {
  title: string;
  accent?: string;
  as?: "h1" | "h2" | "h3" | "p";
};

export type BrandHeroProps = {
  title: string;
  accent?: string;
  lede?: string;
  align?: "start" | "center" | "left";
  panel?: boolean;
  scrim?: boolean;
  titleClass?: string;
};

export type GlassBandProps = {
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  width?: string;
  preset?: string;
  align?: "left" | "right";
  title?: string;
  lede?: string;
  points?: string[];
};

export type ProductHeroProps = {
  title: string;
  accent?: string;
  lede?: string;
  install?: string;
  installLabel?: string;
  layout?: "split" | "centered";
};

export type SectionHeadProps = {
  title: string;
  accent?: string;
  lede?: string;
  size?: "lg" | "md";
  layout?: "stack" | "center";
  as?: "h2" | "h3";
  id?: string;
  more?: Link;
  titleClass?: string;
};

export type FooterShellProps = {
  family?: boolean | FooterFamilyProps;
  size?: ContainerSize;
  credit?: boolean;
  veil?: boolean;
};

export type FooterBrandProps = {
  site: string;
  maker?: string;
  href?: string;
};

export type FooterBottomProps = {
  credit?: boolean;
};

export type BookStepsLabels = {
  turn: string;
  showCover: string;
};

export type BookStepsProps = {
  data: BookStepsData;
  labels?: Partial<BookStepsLabels>;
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
  onpick?: (id: string) => void;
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
  numbered?: boolean;
};

export type PersonalHeroProps = {
  name: string;
  treatment?: "plain" | "dot";
  role?: string;
  line?: string;
  socials?: readonly PersonalSocialLink[];
  labels?: Partial<PersonalHeroLabels>;
};

export type PersonalHeroLabels = {
  socials: string;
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
  newsletter?: Newsletter;
  labels?: Partial<NewsletterBandLabels>;
};

export type NewsletterBandLabels = {
  title: string;
  subscribe: string;
  rss: string;
};

export type TestimonialsLabels = {
  label: string;
  rating: (value: number) => string;
};

export type TestimonialsProps = {
  title?: string;
  accent?: string;
  lede?: string;
  items: TestimonialItem[];
  variant?: "grid" | "featured" | "list";
  labels?: Partial<TestimonialsLabels>;
};

export type ServicesPageLabels = {
  navLabel: string;
};

export type ServicesPageProps = {
  title: string;
  accent?: string;
  lede?: string;
  sections: ServiceSection[];
  labels?: Partial<ServicesPageLabels>;
};
