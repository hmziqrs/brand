import type { ChangeRelease, ChangeSpots } from "../changelog";
import type { ReleasePictureInfo, TopicTone } from "../data";
import type { Link, TopicShelf } from "../vocabulary";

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
};

export type SkeletonSettingsProps = {
  rows?: number;
};

export type TopicCardsProps = {
  items: readonly TopicShelf[];
  /** Link each card to its topic's page instead of filtering. */
  href?: (topic: string) => string;
  /** md (default) or sm, a shorter card. */
  size?: "md" | "sm";
  /** The topic picked now (filter mode). */
  value?: string;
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
};

export type PostListProps = {
  /** `cards` (default), `list`, `archive`, `rows` or `pictures`. */
  variant?: "cards" | "list" | "archive" | "rows" | "pictures";
  /** What an empty list says. Default: the site's `strings.post.empty`. */
  empty?: string;
  /** @deprecated Set `tone` on the post, or topic tones in the site config. */
  tone?: TopicTone;
};
