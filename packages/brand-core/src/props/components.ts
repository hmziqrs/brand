import type {
  BookTone,
  CatalogItem,
  CodeLanguage,
  CommandPaletteGroup,
  DropItem,
  ExperienceRole,
  FlowStepData,
  LineTab,
  NewsletterMessage,
  NotificationItem,
  PersonLink,
  PictureItem,
  ProjectRow,
  ReleaseInstaller,
  ReleaseStep,
  StepCard,
  TerminalLineData,
  ThreadComment,
} from "../data.ts";
import type { DonateOption } from "../donate/chains.ts";
import type { LiveTileKind, LiveTileSnapshot } from "../live.ts";
import type { LiveBentoPreset, LiveBentoScene } from "../live-carousel.ts";
import type { LogoLook } from "../logo.ts";
import type { MaterialTextLook } from "../material-text.ts";
import type { LineArtKind } from "../motion/line-art.ts";
import type { RingMotion, RingPreset } from "../motion/rings.ts";
import type { SceneKind } from "../motion/scenes/index.ts";
import type { ShaderRecipe } from "../shaders/catalog.ts";
import type { SocialPlatform } from "../social.ts";
import type { ThemeMode } from "../theme.ts";
import type { Tone } from "../tones.ts";
import type {
  FamilyEntry,
  FooterColumn,
  HeadingLevel,
  Link,
  NavCta,
  NavItem,
  Newsletter,
  Picture,
  Side,
  Social,
  TocItem,
} from "../vocabulary.ts";

export type MaterialGridProps = {
  preset?: string;
  presetLight?: string;
  live?: boolean;
  veil?: number;
  veilLight?: number;
  stain?: string;
  stainLight?: string;
  cell?: number;
};

export type MaterialWashProps = {
  preset?: string;
};

export type MaterialTextProps = {
  time?: number;
  look?: Partial<MaterialTextLook>;
  paused?: boolean;
};

export type AppMockProps = {
  kind?: "phone" | "desktop" | "web" | "terminal";
  title?: string;
};

export type BrandIconProps = {
  icon: { path: string };
  label?: string;
};

export type CommandProps = {
  command: string;
};

export type DataTableProps = {
  columns: string[];
  rows: string[][];
  variant?: "accent" | "lines";
  names?: number;
  accent?: number;
};

export type DiagonalHatchProps = {
  variant?: "corner" | "frame";
  spacing?: number;
  angle?: number;
  reach?: number;
  bend?: number;
};

export type DitherNameProps = {
  name: string;
  block?: number;
  animate?: boolean;
  hover?: boolean;
};

export type DotFieldProps = {
  gap?: number;
  reach?: number;
};

export type DotNameProps = {
  word: string;
  label?: string;
};

export type DragWindowProps = {
  title: string;
  drag?: boolean;
  bounds?: string;
};

export type FitWordmarkProps = {
  name: string;
  max?: number;
};

export type FooterColumnsProps = {
  columns: readonly FooterColumn[];
  linkClass?: string;
};

export type GlassProps = {
  variant?: "frost" | "smoke" | "tint" | "clear";
  grain?: boolean;
  as?: "div" | "section" | "article" | "aside" | "nav" | "header" | "span" | "li";
};

export type HeatFieldProps = {
  cell?: number;
  lens?: number;
  lift?: number;
};

export type HorizonRingsProps = {
  seed: string;
  awake?: boolean;
  label?: string;
  ripple?: boolean;
  paused?: boolean;
};

export type IconTileProps = {
  tone?: Tone;
};

export type LineArtProps = {
  kind: LineArtKind;
  fit?: boolean;
  held?: boolean;
};

export type LiveBentoCardProps = {
  preset?: LiveBentoPreset;
  items?: readonly LiveBentoScene[];
  label?: string;
  autoplay?: boolean;
  glass?: boolean;
  interval?: number;
  initial?: number;
};

export type MarkProps = {
  symbol: string;
  size?: number;
  material?: string | null;
  look?: Partial<LogoLook>;
  paused?: boolean;
};

export type MarkerProps = {
  filled?: boolean;
};

export type NoticeProps = {
  tone?: "info" | "success" | "warning" | "destructive";
  title: string;
};

export type PixelNameProps = {
  text: string;
  label?: string;
  look?: "dots" | "glyphs";
  pitch?: number;
  min?: number;
  cols?: number;
  reach?: number;
};

export type ProductWindowProps = {
  preset?: string;
  panel?: boolean;
  chrome?: boolean;
  title?: string;
  live?: boolean;
};

export type ResolveTitleProps = {
  text: string;
  as?: "h1" | "h2" | "p";
};

export type RingGaugeProps = {
  value: number;
  tone?: "primary" | "warning" | "destructive";
};

export type SceneProps = {
  kind: SceneKind;
  seed?: string;
  settings?: Record<string, unknown>;
  controls?: boolean;
  still?: boolean;
};

export type SceneStageProps = {
  kind?: SceneKind;
  seed?: string;
  settings?: Record<string, unknown>;
};

export type StatTileProps = {
  value: string;
  label: string;
  detail?: string;
  tone?: "outline" | "oxide";
  digits?: "sans" | "dot";
  accent?: boolean;
  rings?: string;
};

export type StatusRingProps = {
  state?: "on" | "off" | "stale";
  color?: string;
};

export type TagProps = {
  tone?: Tone;
  marker?: boolean;
  href?: string;
};

export type TerminalBodyProps = {
  style?: string | Record<string, string>;
};

export type TocProps = {
  items: TocItem[];
  current?: string;
  numbered?: boolean;
};

export type VoxelFieldProps = {
  size?: number;
  reach?: number;
  lift?: number;
  quiet?: boolean;
};

export type WashGlowProps = {
  preset?: string;
  base?: number;
  baseDark?: number;
  glow?: number;
  radius?: number;
};

export type WordmarkProps = {
  name: string;
  look?: Partial<LogoLook>;
  paused?: boolean;
};

export type CodeBlockProps = {
  code?: string;
  label?: string;
  copy?: boolean;
  langChip?: boolean;
};

export type CommandBarProps = {
  command: string;
  copy?: boolean;
};

export type CommandBoxProps = {
  command: string;
};

export type CornerRingsProps = {
  seed: string;
  color?: string;
  quiet?: boolean;
};

export type LiveNotificationProps = {
  snapshot?: LiveTileSnapshot;
  kind?: LiveTileKind;
  autoplay?: boolean;
  group?: string;
};

export type LiveWidgetProps = {
  snapshot?: LiveTileSnapshot;
  kind?: LiveTileKind;
  autoplay?: boolean;
  presentation?: "widget" | "activity" | "notification";
  group?: string;
};

export type QuestionProps = {
  open?: boolean;
  number?: number;
  topic?: string;
  question?: string;
};

export type RingsProps = {
  seed: string;
  label?: string;
  motion?: RingPreset | RingMotion;
  paused?: boolean;
  thin?: boolean;
  speed?: number;
};

export type SegmentedProps = {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
};

export type FooterFamilyProps = {
  site?: string;
  title?: string;
  sites?: readonly FamilyEntry[];
};

export type LiveActivityProps = {
  snapshot?: LiveTileSnapshot;
  kind?: LiveTileKind;
  autoplay?: boolean;
  group?: string;
};

export type SurfaceTileProps = {
  preset: string;
  title: string;
  body: string;
  tag?: string;
  href?: string;
};

export type TerminalWindowProps = {
  title: string;
};

export type CopyButtonProps = {
  text: string;
  label?: string;
  copy?: string;
  copied?: string;
};

export type PictureCardProps = {
  title: string;
  summary?: string;
  dek?: string;
  meta?: string;
  tag?: string;
  image?: Picture;
  art?: LineArtKind;
  href?: string;
  as?: HeadingLevel;
  size?: "md" | "lg" | "xl" | "row";
  layout?: "stack" | "split";
  picture?: Side;
  more?: string;
  loading?: "lazy" | "eager";
  fetchpriority?: "high" | "low" | "auto";
  pictureClass?: string;
};

export type CodeLinesProps = {
  code: string;
  lang?: CodeLanguage;
};

export type ExperienceRailProps = {
  roles: ExperienceRole[];
};

export type TerminalLineProps = {
  line: TerminalLineData;
  wrap?: boolean;
};

export type StepCardsProps = {
  steps: StepCard[];
};

export type CatalogCardProps = {
  item: CatalogItem;
  picked?: boolean;
};

export type ProjectRowsProps = {
  projects: ProjectRow[];
  href?: string;
  explore?: string;
  label?: string;
};

export type ReleaseLoopProps = {
  version?: string;
  label?: string;
  listLabel?: string;
  steps?: ReleaseStep[];
  installers?: ReleaseInstaller[];
};

export type FooterSocialsProps = {
  socials?: readonly Social[];
  links?: readonly { label: string; href: string }[];
};

export type SiteFooterProps = {
  wordmark?: string;
  site?: string;
  lede?: string;
  tagline?: string;
  columns?: readonly FooterColumn[];
  newsletter?: Newsletter | boolean;
  note?: string;
  rss?: string | false;
  maker?: string | false;
  family?: boolean;
  more?: boolean;
  credit?: boolean;
  signature?: string | false;
  edit?: Link;
  href?: string;
  legal?: string;
  variant?: "calm" | "columns" | "simple" | "minimal";
  socials?: readonly Social[];
  github?: string;
  x?: string;
  size?: "default" | "wide";
};

export type NavBarProps = {
  cta?: NavCta | false;
  secondary?: Link;
  github?: string | false;
  align?: "start" | "end";
  variant?: "bar" | "floating" | "centered";
  sticky?: boolean;
  toggle?: boolean;
  announcement?: { text: string; href: string; preset?: string } | null;
  announcementKey?: string;
  wordmark?: string;
  maker?: string | false;
  href?: string;
  site?: string;
  size?: "default" | "wide";
  rowClass?: string;
  links?: readonly NavItem[];
  currentPath?: string;
};

export type PictureGridProps = {
  items: readonly PictureItem[];
  href?: string;
  filter?: string;
  all?: string;
};

export type NewsletterFormProps = {
  variant?: "inline" | "stacked";
  config?: Newsletter;
  label?: string;
  submit?: string;
  value?: string;
  prefill?: boolean;
  uid?: string;
  messages?: Partial<Record<NewsletterMessage, string>>;
  note?: boolean;
  retryAfter?: number;
};

export type ConsentBannerProps = {
  kinds?: readonly { id: string; label: string; body: string }[];
  policy?: string;
  title?: string | false;
  lede?: string;
  labels?: { decline?: string; accept?: string; choose?: string; save?: string; back?: string };
  variant?: "card" | "bar";
  floating?: boolean;
  storageKey?: string;
};

export type BookProps = {
  title: string;
  note?: string;
  tone?: BookTone;
  depth?: number;
  rest?: [number, number];
  label?: string;
  turned?: boolean;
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
  posters?: readonly string[];
};

export type BandArcsProps = Record<never, never>;

export type InlineCodeProps = Record<never, never>;

export type QuestionsProps = Record<never, never>;

export type RingFieldProps = Record<never, never>;

export type ThemeToggleProps = {
  label?: string;
};

export type ThemeInitProps = {
  fallback?: ThemeMode;
  key?: string;
};

export type SocialIconProps = {
  platform: SocialPlatform;
  label?: string;
};

export type ThemedImageProps = {
  image: Picture;
  loading?: "lazy" | "eager";
  fetchpriority?: "high" | "low" | "auto";
  sizes?: string;
  width?: number;
  height?: number;
};

export type FlowStepsProps = {
  steps: FlowStepData[];
};

export type FileDropProps = {
  label?: string;
  accept?: string;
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

export type CryptoDonateProps = {
  options: readonly DonateOption[];
  variant?: "panel" | "compact" | "rows" | "band";
  coin?: string;
  chain?: string;
  title?: string;
  intro?: string;
  note?: string;
};

export type CommandPaletteProps = {
  groups: CommandPaletteGroup[];
  open?: boolean;
  modal?: boolean;
  placeholder?: string;
};

export type MaterialCardProps = {
  title: string;
  preset?: string;
  seed?: string;
  href?: string;
  named?: boolean;
  animated?: boolean;
  sizes?: string;
};

export type MaterialStageProps = {
  preset?: string;
  seed?: string;
  window?: "solid" | "none";
  title?: string;
  padding?: "sm" | "md" | "lg";
  named?: boolean;
  animated?: boolean;
  sizes?: string;
};

export type BentoProps = Record<never, never>;

export type RollingNumberProps = {
  value: number;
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
