import type { BookTone, CatalogItem, CodeLanguage, CommandPaletteGroup, DropItem, ExperienceRole, FlowStepData, LineTab, NewsletterMessage, NotificationItem, PersonLink, PictureItem, ProjectRow, ReleaseInstaller, ReleaseStep, StepCard, TerminalLineData, ThreadComment } from "../data";
import type { DonateOption } from "../donate/chains";
import type { LiveTileKind, LiveTileSnapshot } from "../live";
import type { LiveBentoPreset, LiveBentoScene } from "../live-carousel";
import type { LogoLook } from "../logo";
import type { MaterialTextLook } from "../material-text";
import type { LineArtKind } from "../motion/line-art";
import type { RingMotion, RingPreset } from "../motion/rings";
import type { SceneKind } from "../motion/scenes";
import type { ShaderRecipe } from "../shaders/catalog";
import type { SocialPlatform } from "../social";
import type { ThemeMode } from "../theme";
import type { Tone } from "../tones";
import type { FamilyEntry, FooterColumn, HeadingLevel, Link, NavCta, NavItem, Newsletter, Picture, Side, Social, TocItem } from "../vocabulary";

export type MaterialGridProps = {
  preset?: string;
  presetLight?: string;
  /** A moving material; off shows its still poster. */
  live?: boolean;
  /** How opaque the veil is in dark mode, 0–1. */
  veil?: number;
  veilLight?: number;
  /** The theme token the visited cells stain with, per mode. */
  stain?: string;
  stainLight?: string;
  /** Pixels. */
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
  /** An icon from `simple-icons`, e.g. `siGithub`, or any `{ path }` in its 24×24 box. */
  icon: { path: string };
  /** Give a label when the logo stands alone; leave it out next to text. */
  label?: string;
};

export type CommandProps = {
  command: string;
};

export type DataTableProps = {
  columns: string[];
  rows: string[][];
  variant?: "accent" | "lines";
  /** Leading columns that hold names: text color, one line. */
  names?: number;
  /** The column that matters, washed in orange in the accent style. The last one by default. */
  accent?: number;
};

export type DiagonalHatchProps = {
  variant?: "corner" | "frame";
  /** Pixels. */
  spacing?: number;
  /** Degrees. */
  angle?: number;
  /** Pixels (corner 190, frame 200). */
  reach?: number;
  /** 0–1 (corner 0.38, frame 0.4). */
  bend?: number;
};

export type DitherNameProps = {
  name: string;
  /** The largest block, in pixels; narrow boxes get smaller blocks. */
  block?: number;
  animate?: boolean;
  hover?: boolean;
};

export type DotFieldProps = {
  /** Pixels. */
  gap?: number;
  /** Pixels. */
  reach?: number;
};

export type DotNameProps = {
  /** Lowercase letters, digits, - . > _ and ■. */
  word: string;
  /** What screen readers hear; the word itself by default. */
  label?: string;
};

export type DragWindowProps = {
  title: string;
  drag?: boolean;
  /** A selector for the element the window stays inside; its parent when none matches. */
  bounds?: string;
};

export type FitWordmarkProps = {
  name: string;
  /** Pixels. */
  max?: number;
};

export type FooterColumnsProps = {
  columns: readonly FooterColumn[];
  /** Classes for every link, after the defaults: a text shadow over a busy stage. */
  linkClass?: string;
};

export type GlassProps = {
  /** frost for text, smoke for long text over busy pictures, tint in the accent, clear for labels and controls only. */
  variant?: "frost" | "smoke" | "tint" | "clear";
  grain?: boolean;
  as?: "div" | "section" | "article" | "aside" | "nav" | "header" | "span" | "li";
};

export type HeatFieldProps = {
  /** Pixels. */
  cell?: number;
  /** Pixels. */
  lens?: number;
  /** 0–1. */
  lift?: number;
};

export type HorizonRingsProps = {
  seed: string;
  awake?: boolean;
  label?: string;
  /** Ripples only while awake; CSS turns it off under reduced motion. */
  ripple?: boolean;
  paused?: boolean;
};

export type IconTileProps = {
  /** Leave it out for the default: an orange icon in a thin outline, no fill. */
  tone?: Tone;
};

export type LineArtProps = {
  kind: LineArtKind;
  /** Map the cursor onto the drawing itself, not its whole host: for a drawing letterboxed in a wider frame, like a post's cover. */
  fit?: boolean;
  /** Answer the cursor's last place even when it is off the host: for a preview that only shows while you point. */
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
  /** The site's two-letter symbol, like Ac for Acme. */
  symbol: string;
  /** Pixels. */
  size?: number;
  /** The shader material the tile wears (`null`: a bare tile). Default: the material of the site config's family entry with this symbol, else bare. */
  material?: string | null;
  /** Look overrides from the logo tweaker; omit for the brand mark. */
  look?: Partial<LogoLook>;
  /** Holds a moving look still where it is. */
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
  /** Screen-reader text; defaults to the text itself. */
  label?: string;
  look?: "dots" | "glyphs";
  /** Pixels. */
  pitch?: number;
  /** Pixels. */
  min?: number;
  /** How many cells across at most, before the cells shrink toward `min`. */
  cols?: number;
  /** Pixels. */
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
  /** A share from 0 to 1 fills the ring that far. A whole number above 1 splits it into that many segments. */
  value: number;
  /** Which color the filled part draws in. `warning` and `destructive` carry a threshold (UsageMeter); the default is the brand's orange. */
  tone?: "primary" | "warning" | "destructive";
};

export type SceneProps = {
  /** Beside the words in a hero: lattice, network, layers. In a thin band: helix, tiles, thread. */
  kind: SceneKind;
  /** The site or project name. The same name always draws the same scene. */
  seed?: string;
  /** The scene's own settings (lattice: atoms, spacing, sizes…), as exported from its tweaker. */
  settings?: Record<string, unknown>;
  /** Pause button. Keep it: motion over five seconds needs a way to stop. */
  controls?: boolean;
  /** One still picture. Scenes are already still for visitors who ask for reduced motion. */
  still?: boolean;
};

export type SceneStageProps = {
  /** Beside the words in a hero: lattice, network, layers. */
  kind?: SceneKind;
  /** The site or project name. The same name always draws the same scene. */
  seed?: string;
  /** The scene's own settings, as exported from its tweaker. */
  settings?: Record<string, unknown>;
};

export type StatTileProps = {
  value: string;
  label: string;
  detail?: string;
  tone?: "outline" | "oxide";
  /** Face: sans or dot. */
  digits?: "sans" | "dot";
  accent?: boolean;
  /** Corner rings drawn from this name. */
  rings?: string;
};

export type StatusRingProps = {
  state?: "on" | "off" | "stale";
  color?: string;
};

export type TagProps = {
  /** A supporting color or a status. Leave it out for a plain grey tag. */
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
  /** 01, 02… in orange instead of the rings, for numbered documents. */
  numbered?: boolean;
};

export type VoxelFieldProps = {
  /** Pixels; half a column's width. */
  size?: number;
  /** Pixels. */
  reach?: number;
  /** Pixels. */
  lift?: number;
  quiet?: boolean;
};

export type WashGlowProps = {
  preset?: string;
  /** How much of the material shows at rest in light mode, 0–1. */
  base?: number;
  /** Same, in dark mode. */
  baseDark?: number;
  /** How much shows under the cursor, 0–1. */
  glow?: number;
  /** Pixels. */
  radius?: number;
};

export type WordmarkProps = {
  name: string;
  /** A look from the logo tweaker: colors, shapes and movement. Leave it out for the brand's own logo. */
  look?: Partial<LogoLook>;
  paused?: boolean;
};

export type CodeBlockProps = {
  code?: string;
  label?: string;
  /** Show a copy button. On by default; turn it off for code people only read. */
  copy?: boolean;
  langChip?: boolean;
};

export type CommandBarProps = {
  command: string;
  /** A Copy button on the right. Leave it off for commands people only read, like examples. */
  copy?: boolean;
};

export type CommandBoxProps = {
  command: string;
};

export type CornerRingsProps = {
  /** Same seed, same rings. */
  seed: string;
  /** The accent ring's color, e.g. the project's kind: "var(--teal)". */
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
  /** Open by default; the reader can close it. */
  open?: boolean;
  /** Numbered lists show 01, 02… in orange instead of the ring. */
  number?: number;
  topic?: string;
  question?: string;
};

export type RingsProps = {
  /** Same name, same rings. */
  seed: string;
  label?: string;
  /**
   * Preset ("ripple-turn", "turn", …) or your own mix of the orange and gray rings.
   * Still by default, and always still under reduced motion.
   */
  motion?: RingPreset | RingMotion;
  paused?: boolean;
  thin?: boolean;
  /** 1 as designed; 2 takes twice as long, 0.5 half as long. */
  speed?: number;
};

export type SegmentedProps = {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
};

export type FooterFamilyProps = {
  /** A family id (or name) to leave out of the row. Default: this site, from the site config. */
  site?: string;
  /** The row's name. Default: the site config's family title. */
  title?: string;
  /** The sites. Default: the site config's family, without this site. */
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
  /** Show words next to the icon ("Copy", "Copy link"). Without it, an icon button with a tooltip. */
  label?: string;
  /** The icon button's word. Default: the site's `strings.code.copy`. */
  copy?: string;
  /** The word after a copy. Default: the site's `strings.code.copied`. */
  copied?: string;
};

export type PictureCardProps = {
  title: string;
  /** One line under the title. */
  summary?: string;
  /** @deprecated Use `summary`. */
  dek?: string;
  meta?: string;
  tag?: string;
  /** The item's own picture; wins over `art`. */
  image?: Picture;
  art?: LineArtKind;
  href?: string;
  /** The title's heading level; default h3. */
  as?: HeadingLevel;
  /** md (default), lg for a pair of leads, xl for the one post a page starts with, row for a list. */
  size?: "md" | "lg" | "xl" | "row";
  /** split puts the picture beside the words from lg up. */
  layout?: "stack" | "split";
  /** Which side the picture sits on in a split or row. */
  picture?: Side;
  /** A "Read the post" line with an arrow. */
  more?: string;
  /** Loading for the image: "eager" for the first card on a page. */
  loading?: "lazy" | "eager";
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
	/** The version the loop starts on; each lap adds one to its last number. */
	version?: string;
	label?: string;
	listLabel?: string;
	steps?: ReleaseStep[];
	installers?: ReleaseInstaller[];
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

export type PictureGridProps = {
  /** The cards, in order; the filter groups come from their `group`. */
  items: readonly PictureItem[];
  href?: string;
  /** The pills' label for screen readers ("Where it runs"); set it to show the pills. */
  filter?: string;
  all?: string;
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

export type BandArcsProps = Record<never, never>;

export type InlineCodeProps = Record<never, never>;

export type QuestionsProps = Record<never, never>;

export type RingFieldProps = Record<never, never>;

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
