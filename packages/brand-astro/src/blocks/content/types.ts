import type { Tone } from "@hmziq/brand-core/tones";
import type { LineArtKind } from "@hmziq/brand-core/motion/line-art";

export type TopicTone = (topic: string) => Tone | undefined;

export type PostItem = {
  title: string;
  summary?: string;
  /** The display date: "May 10, 2026". */
  date: string;
  readingTime?: string;
  /** "May 18, 2026", when the post changed after publishing. */
  updated?: string;
  topic?: string;
  href?: string;
  art?: LineArtKind;
  /** Its tags, without the #. */
  tags?: string[];
  /** Its reading time in minutes, for a topic's total. */
  minutes?: number;
  /** Its number on the blog, oldest first. */
  number?: number;
};

export type PostBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "code"; text: string; lang?: "bash" | "json" | "python" | "rust" | "toml" | "typescript" | "text" }
  | { kind: "links"; items: { label: string; href: string; text: string }[] };

export type PostSection = { id: string; title: string; blocks: PostBlock[] };

export type TopicShelf = { topic: string; count: number; minutes?: number; latest?: string };

export type DocsPage = { title: string; href: string };

/** The docs menu: groups of pages, the first group allowed no title. */
export type DocsMenu = readonly (readonly [title: string | null, pages: readonly DocsPage[]])[];

export type ChangeKind = string;

/** One change: a line with **bold**, `code` and [links](href), or such a line with nested lines under it. */
export type ChangeItem = string | { text: string; sub: readonly string[] };

/** One release: its version, its date ("2026-11-03", or "2026-11-XX" with no day), its title if it has one, and its changes grouped by kind. */
export type Release = {
  v: string;
  date: string;
  title?: string;
  groups: readonly (readonly [kind: ChangeKind, items: readonly ChangeItem[]])[];
};

/** Which part of a release's picture each change names: version, then kind, then one part (or null) per change, in the release's own order. */
export type ChangeSpots = Record<string, Record<string, readonly (string | null)[]>>;

/** What a release's picture says under it: a Tag and a caption; `drawing` frames a line drawing at 16:10. */
export type ReleasePictureInfo = { tag: string; caption: string; drawing?: boolean };

export type SpotState = { current: string | null };

/** A closing link under a changelog: the first is the primary button; `external` opens in a new tab with an arrow. */
export type ReleaseLink = { label: string; href: string; external?: boolean };

export const kindTone: Record<string, Tone> = { Added: "green", Changed: "blue", Fixed: "yellow", Removed: "red", Blog: "pink", CI: "teal", Tests: "purple", Features: "orange" };

export type FaqItem = readonly [topic: string | undefined, question: string, answer: string];

export type LegalBlock = readonly ["p" | "caps", string] | readonly ["ul", string[]] | readonly ["defs", [term: string, text: string][]];

export type LegalDoc = {
  title: string;
  updated: string;
  short: string;
  sections: readonly (readonly [title: string, ...blocks: readonly LegalBlock[]])[];
};

/** A Lucide icon component, or a Simple Icons `{ path }` for another company's logo. */
export type ChannelIcon = ((props: Record<string, unknown>) => unknown) | { path: string };

export type Channel = {
  name: string;
  note: string;
  href: string;
  icon?: ChannelIcon;
  /** The handle to look for, in small mono type under the note (cards only). */
  handle?: string;
  /** The card in solid oxide: the channel to use first (cards only). */
  oxide?: boolean;
};

export type InstallStep = {
  title: string;
  body: string;
  command?: string;
  commands?: readonly (readonly [manager: string, command: string])[];
};
