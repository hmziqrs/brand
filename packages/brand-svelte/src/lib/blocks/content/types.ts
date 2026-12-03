import type { Component } from "svelte";
import type { Tone } from "@hmziq/brand-core/tones";
import type { Channel as CoreChannel, PostItem as CorePostItem } from "@hmziq/brand-core/vocabulary";

/*
 * The content blocks' types. Shapes shared with other blocks come from core's
 * vocabulary and changelog; the names here stay for back-compat.
 */

export type { TopicShelf } from "@hmziq/brand-core/vocabulary";
/** First link is the primary button; `external` opens in a new tab. */
export type { Link as ReleaseLink } from "@hmziq/brand-core/vocabulary";
export type { ChangeItem, ChangeSpots, ChangeRelease as Release } from "@hmziq/brand-core/changelog";
/** @deprecated Use `KIND_TONE` from `@hmziq/brand-core/changelog`. */
export { KIND_TONE as kindTone } from "@hmziq/brand-core/changelog";

export type TopicTone = (topic: string) => Tone | undefined;

/**
 * One post in a list, or the post a post page is about: core's `PostItem`
 * with `date` and `updated` as display strings ("May 10, 2026") and mutable `tags`.
 */
export type PostItem = Omit<CorePostItem, "date" | "updated" | "tags"> & {
	/** Format: "May 10, 2026". */
	date: string;
	/** Shown only when edited after publishing; same format as `date`. */
	updated?: string;
	/** Without the `#`. */
	tags?: string[];
};

export type PostBlock =
	| { kind: "p"; text: string }
	| { kind: "list"; items: string[] }
	| { kind: "code"; text: string; lang?: "bash" | "json" | "python" | "rust" | "toml" | "typescript" | "text" }
	| { kind: "links"; items: { label: string; href: string; text: string }[] };

export type PostSection = { id: string; title: string; blocks: PostBlock[] };

export type DocsPage = { title: string; href: string };

/** The first group may have no title. */
export type DocsMenu = readonly (readonly [title: string | null, pages: readonly DocsPage[]])[];

export type ChangeKind = string;

/** `drawing` frames a line drawing at 16:10. */
export type ReleasePictureInfo = { tag: string; caption: string; drawing?: boolean };

export type SpotState = { current: string | null };

export type FaqItem = readonly [topic: string | undefined, question: string, answer: string];

export type LegalBlock = readonly ["p" | "caps", string] | readonly ["ul", string[]] | readonly ["defs", [term: string, text: string][]];

export type LegalDoc = {
	title: string;
	updated: string;
	short: string;
	sections: readonly (readonly [title: string, ...blocks: readonly LegalBlock[]])[];
};

export type ChannelIcon = Component<{ class?: string }> | { path: string };

/** One contact channel: where to write and what it is for, with a Lucide icon or a Simple Icons `{ path }`. */
export type Channel = CoreChannel<ChannelIcon>;

export type InstallStep = {
	title: string;
	body: string;
	command?: string;
	commands?: readonly (readonly [manager: string, command: string])[];
};
