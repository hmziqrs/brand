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
