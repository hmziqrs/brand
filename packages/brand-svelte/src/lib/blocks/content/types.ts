import type { Component } from "svelte";
import type { Tone } from "@hmziq/brand-core/tones";
import type { Channel as CoreChannel, PostItem as CorePostItem } from "@hmziq/brand-core/vocabulary";

/*
 * The content blocks' types. Shapes shared with other blocks come from core's
 * vocabulary and changelog; the names here stay for back-compat.
 */

/** A post's topic on a front page: how many posts, their minutes and the newest one's title. */
export type { TopicShelf } from "@hmziq/brand-core/vocabulary";
/** A closing link under a changelog: the first is the primary button; `external` opens in a new tab with an arrow. */
export type { Link as ReleaseLink } from "@hmziq/brand-core/vocabulary";
export type { ChangeItem, ChangeSpots, ChangeRelease as Release } from "@hmziq/brand-core/changelog";
/** @deprecated Use `KIND_TONE` from `@hmziq/brand-core/changelog`. */
export { KIND_TONE as kindTone } from "@hmziq/brand-core/changelog";

/** A topic's color, looked up from the topic's name. */
export type TopicTone = (topic: string) => Tone | undefined;

/**
 * One post in a list, or the post a post page is about: core's `PostItem`
 * with `date` and `updated` as display strings ("May 10, 2026") and mutable `tags`.
 */
export type PostItem = Omit<CorePostItem, "date" | "updated" | "tags"> & {
	/** The display date: "May 10, 2026". */
	date: string;
	/** "May 18, 2026", when the post changed after publishing. */
	updated?: string;
	/** Its tags, without the #. */
	tags?: string[];
};

/** One block of a post's text: a paragraph, a list, code, or links out with a line each. */
export type PostBlock =
	| { kind: "p"; text: string }
	| { kind: "list"; items: string[] }
	| { kind: "code"; text: string; lang?: "bash" | "json" | "python" | "rust" | "toml" | "typescript" | "text" }
	| { kind: "links"; items: { label: string; href: string; text: string }[] };

/** A part of a post: its heading's id and title, then its blocks. */
export type PostSection = { id: string; title: string; blocks: PostBlock[] };

/** A page in the docs menu. */
export type DocsPage = { title: string; href: string };

/** The docs menu: groups of pages, the first group allowed no title. */
export type DocsMenu = readonly (readonly [title: string | null, pages: readonly DocsPage[]])[];

/** A kind of change, kept in one color across a whole changelog. */
export type ChangeKind = string;

/** What a release's picture says under it: a Tag and a caption; `drawing` frames a line drawing at 16:10. */
export type ReleasePictureInfo = { tag: string; caption: string; drawing?: boolean };

/** A picture's link to the changes: the part the pointer is on, read and set by the picture and the notes. */
export type SpotState = { current: string | null };

/** One question in a FAQ: its topic, the question and the answer. */
export type FaqItem = readonly [topic: string | undefined, question: string, answer: string];

/** One block of a legal section, the lab's four kinds. The lists stay mutable, as the lab's are (legal-text.ts: `["ul", string[]]`): Bullets takes `string[]`. */
export type LegalBlock = readonly ["p" | "caps", string] | readonly ["ul", string[]] | readonly ["defs", [term: string, text: string][]];

/** A legal document: its title, its date, the short version and its sections. */
export type LegalDoc = {
	title: string;
	updated: string;
	short: string;
	sections: readonly (readonly [title: string, ...blocks: readonly LegalBlock[]])[];
};

/** A Lucide line icon, or a Simple Icons `{ path }` for another company's logo. */
export type ChannelIcon = Component<{ class?: string }> | { path: string };

/** One contact channel: where to write and what it is for, with a Lucide icon or a Simple Icons `{ path }`. */
export type Channel = CoreChannel<ChannelIcon>;

/** One step of an install: what to do, and the command that does it. */
export type InstallStep = {
	title: string;
	body: string;
	/** The command to copy. */
	command?: string;
	/** One command per package manager, with a switch between them. */
	commands?: readonly (readonly [manager: string, command: string])[];
};
