import type { AboutPageData } from "../about-page.ts";
import type { AskAiIntent, AskAiProvider } from "../ask-ai.ts";
import type { ChangeRelease, ChangeSpots } from "../changelog.ts";
import type { ContactPageData } from "../contact-page.ts";
import type {
  ChannelData,
  InstallCommand,
  InstallStep,
  ProjectRow,
  ProviderPageData,
  ReleaseChannel,
  ReleaseInstaller,
  ReleasePictureInfo,
} from "../data.ts";
import type { Site } from "../site.ts";
import type {
  DocsBlock,
  DocsMenuGroup,
  DocsPageData,
  DocsSearchItem,
  DocsSiteData,
  DocsTrailCrumb,
  DocsVersion,
} from "../docs-reference.ts";
import type { FaqPageData } from "../faq-search.ts";
import type { LegalDoc, LegalDocument } from "../legal-page.ts";
import type { LineArtKind } from "../motion/line-art.ts";
import type { NotFoundPageData } from "../not-found-page.ts";
import type { RichBlock } from "../rich-blocks.ts";
import type { SocialPlatform } from "../social.ts";
import type { Tone } from "../tones.ts";
import type { SiteHeadProps } from "./site.ts";
import type { Author, DateInput, HeadingLevel, Link, Picture, PostItem, TocItem, TopicShelf } from "../vocabulary.ts";
import type { NavBarProps, ProjectCardLabels, ProviderCardLabels, SiteFooterProps } from "./components.ts";
import type { NewsletterBandProps } from "./sections.ts";

export type BylineLabels = {
  writtenBy: string;
  authorOn: (name: string, platform: string) => string;
};

export type BylineProps = {
  author?: Author;
  label?: string;
  socials?: boolean;
  labels?: Partial<BylineLabels>;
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
  labels?: Partial<DocsPagerLabels>;
};

export type DocsPagerLabels = {
  label: string;
  previous: string;
  next: string;
};

export type DocsReferenceProps = {
  site: DocsSiteData;
  here?: string;
  prefix?: string;
  offset?: number;
  labels?: Partial<DocsReferenceLabels>;
};

export type DocsReferenceLabels = {
  pages: string;
  menu: string;
  edit: string;
  github: (product: string) => string;
  updated: (date: string) => string;
  contents: string;
  nav?: Partial<DocsNavLabels>;
  search?: Partial<DocsSearchLabels>;
  pager?: Partial<DocsPagerLabels>;
};

export type DocsTitleProps = {
  title: string;
  lede?: string;
  trail?: readonly (string | DocsTrailCrumb)[];
  seed?: string;
  thin?: boolean;
};

export type FaqPageProps = {
  data: FaqPageData;
  labels?: Partial<FaqPageLabels>;
};

export type FaqPageLabels = {
  search: string;
  topics: string;
  reviewed: string;
  empty: string;
  emptyEnd: string;
  summary: string;
  shownOf: (shown: string) => string;
};

export type LegalPageProps = {
  docs: LegalDoc[];
  labels?: Partial<LegalPageLabels>;
};

export type LegalPageLabels = {
  documents: string;
};

export type MagazineIndexLabels = {
  all: string;
  latest: string;
  empty: (topic: string) => string;
  read: string;
  furtherBack: string;
  shelf: string;
  shelfLede: string;
};

export type MagazineIndexProps = {
  posts: readonly PostItem[];
  lead?: string;
  topics: readonly string[];
  tone?: Site["topicTone"];
  title: string;
  accent?: string;
  lede?: string;
  labels?: Partial<MagazineIndexLabels>;
};

export type PullQuoteLabels = {
  source: string;
};

export type PullQuoteProps = {
  variant?: "margin" | "left" | "ring" | "signed" | "tldr" | "oxide";
  repeated?: boolean;
  sign?: string;
  labels?: Partial<PullQuoteLabels>;
};

export type ReleaseHeadLabels = {
  breaking: string;
};

export type ReleaseHeadProps = {
  release: ChangeRelease;
  level?: 2 | 3;
  longDate?: boolean;
  anchor?: boolean;
  labels?: Partial<ReleaseHeadLabels>;
};

export type ReleasePictureProps = {
  tag: string;
  caption: string;
  drawing?: boolean;
};

export type RichBlocksProps = {
  blocks: readonly RichBlock[];
};

export type LegalSectionProps = {
  n: number;
  title: string;
  prefix?: string;
  headingId?: string;
};

export type DocsNavLabels = {
  label: string;
  noMatch: (query: string) => string;
};

export type { DocsSearchItem };

export type DocsSearchProps = {
  items: readonly DocsSearchItem[];
  label?: string;
  placeholder?: string;
  hotkey?: boolean;
  slash?: boolean;
  indexUrl?: string;
  locale?: string;
  value?: string;
  labels?: Partial<DocsSearchLabels>;
  onsearch?: (detail: { query: string; locale: string; results: number }) => void;
};

export type DocsSearchLabels = {
  search: string;
  placeholder: string;
  loading: string;
  nothingMatches: (query: string) => string;
  empty?: string;
  open: string;
  close: string;
};

export type NotFoundPageLabels = {
  next: string;
};

export type NotFoundPageProps = {
  data: NotFoundPageData;
  art?: "dots" | "rings" | false;
  seed?: string;
  labels?: Partial<NotFoundPageLabels>;
};

export type PastReleasesProps = {
  release: ChangeRelease;
  fold?: boolean;
  collapsible?: boolean;
  level?: 2 | 3;
  longDate?: boolean;
  anchor?: boolean;
  spots?: ChangeSpots;
  full?: ChangeRelease;
};

export type PostCardLabels = {
  read: string;
};

export type PostCardProps = {
  post: PostItem;
  featured?: boolean;
  as?: HeadingLevel;
  more?: string;
  tone?: Site["topicTone"];
  labels?: Partial<PostCardLabels>;
};

export type PostContentsLabels = {
  contents: string;
};

export type PostContentsProps = {
  items: readonly TocItem[];
  variant?: "inline" | "float" | "left" | "right" | "rail";
  label?: string;
  numbered?: boolean;
  side?: "left" | "right";
  progress?: string;
  labels?: Partial<PostContentsLabels>;
};

export type PostMetaLabels = {
  updated: string;
  minutes?: (count: number) => string;
};

export type PostMetaProps = {
  post: PostItem;
  topicHref?: (topic: string) => string;
  link?: boolean;
  tone?: Site["topicTone"];
  labels?: Partial<PostMetaLabels>;
};

export type ReleaseNotesProps = {
  release: ChangeRelease;
  variant?: "grouped" | "summary";
  collapsible?: boolean;
  spots?: ChangeSpots;
  full?: ChangeRelease;
  labels?: Partial<ReleaseNotesLabels>;
};

export type ReleaseNotesLabels = {
  hide: string;
  showAll: (count: number) => string;
};

export type TimelineProps<T = unknown> = {
  items: readonly T[];
  variant?: "rail" | "axis";
  current?: (item: T, index: number) => boolean;
  "data-slot"?: string;
};

export type ReleaseTimelineProps = {
  releases: ChangeRelease[];
  skip?: number;
  latest?: string;
};

export type ReleaseFiltersProps = {
  releases: ChangeRelease[];
  kind?: string;
  query?: string;
  folds?: number;
  open?: boolean;
  search?: string;
  labels?: Partial<ReleaseFiltersLabels>;
};

export type ReleaseFiltersLabels = {
  search: string;
  breaking: string;
  openOlder: (count: number) => string;
  fold: string;
};

export type ContactChannelsProps = {
  note?: string;
  variant?: "list" | "cards";
  cols?: 2 | 3 | 4;
  channels: ChannelData[];
  labels?: Partial<ContactChannelsLabels>;
};

export type ContactChannelsLabels = {
  open: string;
  copy: string;
  opensNewTab: string;
};

export type PostHeaderProps = {
  title: string;
  lede?: string;
  date: DateInput;
  updated?: DateInput;
  readingTime?: string;
  minutes?: number;
  topic?: string;
  tone?: Tone | ((topic: string) => Tone | undefined);
  topicHref?: (topic: string) => string;
  author?: Author | false;
  tags?: readonly { label: string; href?: string }[];
  cover?: Picture;
  art?: LineArtKind;
  width?: "narrow" | "wide";
  align?: "rail" | "start";
  coverMode?: "frame" | "band";
  back?: { label: string; href: string };
};

export type PostArticleLabels = {
  related: string;
  tldr: string;
};

export type { AskAiIntent, AskAiProvider };

export type AskAiVariant = "bar" | "compact" | "sentence";

export type AskAiBarLabels = {
  label: string;
  on: (name: string) => string;
  sentence: string;
  copyPrompt: string;
  copyMarkdown: string;
  viewMarkdown: string;
  copied: string;
  copyFailed: string;
  geminiHint: string;
};

export type AskAiEventDetail = {
  provider: string;
  action: "open" | "copy";
  url: string;
};

export type AskAiBarProps = {
  url: string;
  title?: string;
  intent?: AskAiIntent;
  prompt?: string;
  variant?: AskAiVariant;
  providers?: readonly AskAiProvider[];
  markdownUrl?: string;
  llmsUrl?: string;
  label?: string;
  labels?: Partial<AskAiBarLabels>;
  onask?: (detail: AskAiEventDetail) => void;
};

export type PostArticleProps = {
  post: PostItem;
  url: string;
  toc?: readonly TocItem[];
  author?: Author | false;
  tagHref?: (tag: string) => string;
  topicHref?: (topic: string) => string;
  contents?: "inline" | "float";
  contentsSide?: "left" | "right";
  share?: boolean | Partial<Omit<ShareBarProps, "url" | "title">>;
  askAi?: boolean | Partial<Omit<AskAiBarProps, "url" | "title">>;
  back?: Link;
  header?: { width?: "narrow" | "wide"; align?: "rail" | "start"; coverMode?: "frame" | "band" };
  newsletter?: boolean | NewsletterBandProps;
  related?: readonly PostItem[];
  relatedTitle?: string;
  tone?: Site["topicTone"];
  cta?: { title: string; line?: string; href?: string; label?: string };
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
  pagerLabels?: Partial<DocsPagerLabels>;
  labels?: Partial<PostArticleLabels>;
};

export type PostListLabels = {
  empty: string;
  read: string;
};

export type PostListProps = {
  posts: readonly PostItem[];
  variant?: "cards" | "pictures";
  empty?: string;
  lead?: boolean;
  leadAs?: HeadingLevel;
  columns?: 2 | 3;
  as?: HeadingLevel;
  promote?: boolean;
  tone?: Site["topicTone"];
  pictureClass?: string;
  labels?: Partial<PostListLabels>;
};

export type BlogIndexLabels = {
  all: string;
  search: string;
};

export type BlogIndexProps = {
  posts: readonly PostItem[];
  topics: readonly string[];
  title?: string;
  lede?: string;
  search?: string;
  tone?: Site["topicTone"];
  labels?: Partial<BlogIndexLabels>;
};

export type ShareBarLabels = {
  label: string;
  more: string;
  copy: string;
  on: (name: string) => string;
  sentence: string;
};

export type ShareBarProps = {
  url: string;
  title: string;
  variant?: "bar" | "tiles" | "rings" | "sentence";
  via?: string;
  label?: string;
  more?: string;
  hover?: "text" | "brand";
  networks?: readonly SocialPlatform[];
  labels?: Partial<ShareBarLabels>;
};

export type TopicCardsLabels = {
  all: string;
  showing: (count: number) => string;
  posts: (count: number) => string;
  minutes: (minutes: number) => string;
  latest: (title: string) => string;
};

export type TopicCardsProps = {
  items: readonly TopicShelf[];
  href?: (topic: string) => string;
  size?: "md" | "sm";
  value?: string;
  all?: string;
  tone?: Site["topicTone"];
  labels?: Partial<TopicCardsLabels>;
};

export type ReleaseTimelinePageProps = {
  releases: ChangeRelease[];
  title?: string;
  accent?: string;
  lede?: string;
  numbers?: [string, string][];
  filters?: boolean;
  open?: number;
  spots?: ChangeSpots;
  pictures?: Record<string, ReleasePictureInfo>;
  links?: Link[];
  search?: string;
  latest?: boolean;
  bare?: boolean;
  anchors?: boolean;
  syncUrl?: boolean;
  labels?: Partial<ReleaseTimelinePageLabels>;
};

export type ReleaseTimelinePageLabels = {
  latest: string;
  empty: string;
  in: (kind: string) => string;
};

export type LegalDocumentProps = {
  doc: LegalDocument;
  lede?: string;
  note?: string;
  labels?: Partial<LegalDocumentLabels>;
};

export type LegalDocumentLabels = {
  updated: string;
  contents: string;
  summary: string;
  questions: string;
  history: string;
};

export type ChannelCardLabels = {
  open: string;
  copy: string;
  opensNewTab: string;
};

export type ChannelCardProps = {
  href: string;
  label: string;
  value?: string;
  summary?: string;
  external?: boolean;
  primary?: boolean;
  copy?: boolean;
  copyText?: string;
  openLabel?: string;
  copyLabel?: string;
  variant?: "card" | "row";
  labels?: Partial<ChannelCardLabels>;
};

export type CtaPanelProps = {
  title: string;
  line?: string;
};

export type PagerLinkLabels = {
  previous: string;
  next: string;
};

export type PagerLinkProps = {
  href: string;
  kind: "prev" | "next";
  label?: string;
  labels?: Partial<PagerLinkLabels>;
};

export type NumberedHeadingProps = {
  number?: number;
};

export type ContactPageProps = {
  data: ContactPageData;
  labels?: Partial<ContactPageLabels>;
};

export type ContactPageLabels = {
  open: string;
  copy: string;
  opensNewTab: string;
  elsewhere: string;
};

export type AboutPageProps = {
  lede?: string;
  note?: string;
  back?: { label: string; href: string };
  data: AboutPageData;
};

export type ChecksProps = {
  items: string[];
};

export type InstallBlockLabels = {
  packageManager: string;
};

export type InstallBlockProps = {
  commands: readonly InstallCommand[];
  items: string[];
  version?: string;
  docs?: Link;
  labels?: Partial<InstallBlockLabels>;
  oncopy?: (detail: { command: string; manager: string }) => void;
};

export type DocsLayoutLabels = {
  nav: string;
  pages: string;
  menu: string;
  edit: string;
  github: (product: string) => string;
  updated: (date: string) => string;
  reviewed: (date: string) => string;
  contents: string;
  version: string;
  copyHeadingLink: string;
  pager?: Partial<DocsPagerLabels>;
  search?: Partial<DocsSearchLabels>;
  sidebar?: Partial<DocsSidebarLabels>;
};

export type DocsLayoutProps = {
  site: DocsSiteData;
  page: DocsPageData;
  locale?: string;
  toc?: readonly TocItem[];
  trail?: DocsTrailCrumb[];
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
  homeHref?: string;
  versions?: DocsVersion[];
  searchIndexUrl?: string;
  chrome?: boolean;
  path?: string;
  meta?: Partial<SiteHeadProps>;
  nav?: Partial<NavBarProps> | false;
  footer?: Partial<SiteFooterProps> | false;
  labels?: Partial<DocsLayoutLabels>;
};

export type ReadingShellLabels = {
  menu: string;
  contents: string;
};

export type ReadingShellProps = {
  labels?: Partial<ReadingShellLabels>;
  railAt?: "md" | "lg" | "stack";
  measure?: boolean;
};

export type DocsSidebarLabels = {
  label: string;
  toggle: string;
  expandGroup: (name: string) => string;
  collapseGroup: (name: string) => string;
  external: string;
};

export type DocsSidebarProps = {
  menu: DocsMenuGroup[];
  currentSlug: string;
  hrefForSlug: (slug: string) => string;
  homeHref?: string;
  versions?: DocsVersion[];
  persistenceKey?: string;
  labels?: Partial<DocsSidebarLabels>;
};

export type DownloadPageLabels = {
  stable: string;
  latest: string;
  download: string;
  assetsLabel: string;
  size: string;
  otherPlatforms: string;
  allVersions: string;
};

export type DownloadPageProps = {
  title: string;
  accent?: string;
  lede?: string;
  channels: ReleaseChannel[];
  detected?: ReleaseInstaller;
  labels?: Partial<DownloadPageLabels>;
};

export type InstallPageLabels = {
  version: (version: string) => string;
  docs: string;
};

export type InstallPageProps = {
  title: string;
  accent?: string;
  lede?: string;
  packageName: string;
  version?: string;
  docs?: Link;
  repo?: Link;
  commands: InstallCommand[];
  features?: string[];
  steps?: InstallStep[];
  labels?: Partial<InstallPageLabels>;
};

export type ProjectDetailLabels = Pick<
  ProjectCardLabels,
  "stars" | "forks" | "lastCommit" | "topicsLabel" | "linksLabel"
>;

export type ProjectDetailProps = {
  project: ProjectRow;
  back?: Link;
  labels?: Partial<ProjectDetailLabels>;
};

export type ProjectIndexLabels = {
  topicsLabel: string;
  noProjects: string;
};

export type ProjectIndexProps = {
  title: string;
  accent?: string;
  lede?: string;
  projects: ProjectRow[];
  topics?: string[];
  value?: string;
  href?: (p: ProjectRow) => string;
  labels?: Partial<ProjectIndexLabels>;
};

export type ProviderPageLabels = ProviderCardLabels;

export type ProviderPageProps = {
  data: ProviderPageData;
  labels?: Partial<ProviderPageLabels>;
};
