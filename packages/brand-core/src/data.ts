import type { Picture } from "./vocabulary";
import type { HeadImage } from "./head";
import type { Channel } from "./vocabulary";
import type { LineArtKind } from "./motion/line-art";
import type { Tone } from "./tones";

export type BookStep = {
	n: string;
	label: string;
	title: string;
	body: string;
	meta: [string, string];
	doc: { title: string; art: LineArtKind; tone: BookTone };
};

export type BookStepsData = {
	kicker: string;
	title: string;
	accent?: string;
	eyebrow: string;
	seed: string;
	back: { title: string; body: string };
	steps: BookStep[];
};

export type BookTone = "oxide" | "ink" | "paper";

export type ExperienceRole = { org: string; role: string; dates: string; year: string; line: string; now?: boolean };

export type StackDiscipline = { n: string; name: string; title: string; dek: string; art: LineArtKind; tools: string[] };

/** A changelog group's kind ("Added", "Fixed", ...). Keep-a-Changelog kinds get their tone from core's `KIND_TONE`. */
export type ChangeKind = string;

/** The docs menu: groups of pages, the first group allowed no title. */
export type DocsMenu = readonly (readonly [title: string | null, pages: readonly DocsPage[]])[];

export type DocsPage = { title: string; href: string };

export type FaqItem = readonly [topic: string | undefined, question: string, answer: string];

export type InstallStep = {
	title: string;
	body: string;
	command?: string;
	commands?: readonly (readonly [manager: string, command: string])[];
};

export type PostBlock =
	| { kind: "p"; text: string }
	| { kind: "list"; items: string[] }
	| { kind: "code"; text: string; lang?: "bash" | "json" | "python" | "rust" | "toml" | "typescript" | "text" }
	| { kind: "links"; items: { label: string; href: string; text: string }[] };

export type PostSection = { id: string; title: string; blocks: PostBlock[] };

/** What a release's picture says under it: a Tag and a caption; `drawing` frames a line drawing at 16:10. */
export type ReleasePictureInfo = { tag: string; caption: string; drawing?: boolean };

export type SpotState = { current: string | null };

/** @deprecated Topic colors come from `site.topicTone(topic)`; pin them with `site.topics.tones`. */
export type TopicTone = (topic: string) => Tone | undefined;

/** A crumb of where the page sits: the last one is the page itself, with no href. */
export type Crumb = { label: string; href?: string };

/** Nothing (or undefined) means success. See APP-BLOCKS.md, "Shared rules". */
export type FormResult = { message: string; field?: string } | undefined;

/** `pattern` is a regex string. */
export type PasswordRule = { label: string; pattern: string };

export type PricingBilling = { label: string; options: string[] };

export type PricingCell = boolean | string;

export type PricingCompareData = {
	title: string;
	accent: string;
	lede: string;
	corner: string;
	groups: PricingGroup[];
	foot: string;
};

export type PricingFaqData = { title: string; lede?: string; items: { q: string; a: string }[] };

export type PricingGroup = { name: string; rows: [string, ...PricingCell[]][] };

export type PricingHeroData = { title: string; accent: string; lede: string };

/** Per-billing-mode arrays are parallel: index matches monthly, yearly, lifetime. */
export type PricingTier = {
	name: string;
	tab: string;
	for: string;
	art: LineArtKind;
	amount: string[];
	unit: string[];
	short: string[];
	note: string[];
	cta: string;
	act: string;
	pick?: boolean;
	badge?: string;
	items: string[];
};

export type ShellPart = { text: string; tone?: "function" | "string" | "keyword" };

export type TerminalLineData =
	| ["cmd", string]
	| ["note", string]
	| ["step", string, string?]
	| ["ok", string]
	| ["kv", string, string];

export type Token = { content: string; color?: string };

/** `symbol` is two letters, shown by the Mark. */
export type Workspace = {
	id: string;
	name: string;
	symbol: string;
	href: string;
};

/** The languages both kits highlight with shiki; `text` is unhighlighted. */
export type CodeLanguage = "bash" | "css" | "html" | "json" | "python" | "rust" | "svelte" | "toml" | "typescript" | "text";

/** A row menu item: a link with `href`, or an item that acts. */
export type RowActionItem = {
  label: string;
  href?: string;
  /** Marks the item as one that acts; the `row-action` event carries the name. Ignored on links. */
  action?: string;
  tone?: "destructive";
  disabled?: boolean;
};

/** One numbered step: its number, a word, a title and a body. */
export type StepCard = {
	/** The step's number; two digits from the order when left out. */
	n?: string;
	word: string;
	title: string;
	body: string;
};

export type CatalogItem = {
	id: string;
	title: string;
	line?: string;
	tag?: string;
	rows?: { label: string; value: string }[];
	/** A logo from `simple-icons`, or any `{ path }` in its 24×24 box. */
	icon?: { path: string };
	/** Shown only when `icon` is absent. */
	letter?: string;
	label?: string;
};

/** One tile of a surface bento: its art is an AppMock of `mock.kind`. */
export type Surface = {
	title: string;
	body: string;
	tag?: string;
	preset: string;
	mock: { kind: "phone" | "desktop" | "web" | "terminal"; title?: string };
	href?: string;
};

export type ProjectRow = {
	id: string;
	name: string;
	/** Two letters. */
	symbol: string;
	preset: string;
	kicker: string;
	title: string;
	body: string;
	facts: string[];
	panel: { kind: "terminal"; title: string; lines: TerminalLineData[] } | { kind: "code"; title: string; code: string };
};

export type ReleaseStep = {
	label: string;
	detail: string;
	/** What happened, under the version; {version} and {previous} are filled in. */
	log: string;
};

export type ReleaseInstaller = {
	os: "mac" | "windows" | "linux";
	target: string;
	/** The file name; {version} is filled in. */
	file: string;
	sign: string;
	size: string;
};

export type PersonLink = { label: string; href: string; icon: { path: string } };

export type ContactPerson = { name: string; role: string; years: string; cv: string; status: string; links?: PersonLink[] };

export type Commitment = { n: string; title: string; body: string };

export type CommitmentsData = {
	kicker: string;
	title: string;
	seed: string;
	items: Commitment[];
};

/** A contact channel's data. A kit adds its icon: a Lucide component or a `{ path }` logo. */
export type ChannelData = Omit<Channel, "icon">;

export type ContactDirectData = {
	title: string;
	lede: string;
	pick: string;
	replies: string;
	person: ContactPerson;
	channels: ChannelData[];
	how: BookStepsData;
	facts: { kicker: string; seed: string; items: { value: string; label: string; oxide?: boolean }[] };
	faq: PricingFaqData & { kicker: string };
};

export type AboutEssayData = {
	title: string;
	/** The part of the title in oxide; it must end the title. */
	accent: string;
	lede: string;
	believe: {
		kicker: string;
		title: string;
		lead: { before: string; hit: string; after: string };
		paragraphs: string[];
	};
	commitments: CommitmentsData;
	stack: { kicker: string; title: string; aside: string; foot: string; items: StackDiscipline[] };
	who: {
		kicker: string;
		title: string;
		body: string;
		bio: string;
		links: { work: string; cv: string };
		rail: { kicker: string };
		roles: ExperienceRole[];
	};
	person: ContactPerson;
};

/** A profile link in a personal hero: its name and its address. Each kit adds the icon. */
export type PersonalSocialLink = {
  label: string;
  href: string;
};

/** A share image: core's HeadImage, or a picture (an imported image's src with its alt, width and height). */
export type SiteHeadImage = HeadImage | Picture;

/** A picture card's words, its own picture or line drawing, and the PictureGrid filter group it sits in. */
export type PictureItem = {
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
  /** Must match one of the PictureGrid filter values. */
  group?: string;
};

/** The message a newsletter form shows: its own state, or the reason it failed. */
export type NewsletterMessage = "invalid" | "captcha" | "sending" | "done" | "busy" | "failed" | "offline";

/** `href` starts that provider's sign-in. */
export type AuthProvider = {
  id: string;
  label: string;
  href: string;
};

/** One FlowSteps card's words; each kit adds its own `icon`. */
export type FlowStepData = {
  name: string;
  when: string;
  caption: string;
};

export type DropItem = {
	id: string;
	name: string;
	size: number;
	progress?: number;
	error?: string;
};

export type ThreadComment = {
	id: string;
	name: string;
	at: string;
	body: string;
	author?: boolean;
	replies?: ThreadComment[];
};

export type NotificationItem = {
	id: string;
	title: string;
	body?: string;
	at: string;
	day: string;
	unread?: boolean;
	href?: string;
};

export type LineTab = {
	value: string;
	label: string;
	count?: number;
};

export type InstallCommand = readonly [manager: string, command: string];

export type CommandPaletteAction = {
  label: string;
  shortcut?: string[];
  href?: string;
};

export type CommandPaletteItem = {
  id: string;
  title: string;
  subtitle?: string;
  kind?: string;
  shortcut?: string[];
  keywords?: string[];
  primary?: string;
  href?: string;
  actions?: CommandPaletteAction[];
};

export type CommandPaletteGroup = {
  heading: string;
  items: CommandPaletteItem[];
};
