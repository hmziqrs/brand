import type { ChangeRelease, ChangeSpots } from "../changelog";
import type { PricingBilling, PricingCompareData, PricingFaqData, PricingHeroData, PricingTier, TopicTone } from "../data";
import type { HeadingLevel, PostItem, TocItem } from "../vocabulary";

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

export type PricingPageProps = {
  hero: PricingHeroData;
  billing: PricingBilling;
  example?: string;
  tiers: PricingTier[];
  compare: PricingCompareData;
  faq: PricingFaqData;
  href?: string;
};

export type ReleaseLoopProps = {
  /** The version the loop starts on; each lap adds one to its last number. */
  version?: string;
  label?: string;
  listLabel?: string;
};

export type ReleaseNotesProps = {
  release: ChangeRelease;
  variant?: "grouped" | "tagged" | "columns" | "tabs" | "summary";
  spots?: ChangeSpots;
  /** Unfiltered release, so filtered changes keep their spot. */
  full?: ChangeRelease;
};
