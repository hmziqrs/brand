/**
 * The Astro kit's shared types: the vocabulary every piece speaks (from
 * @hmziq/brand-core), the site config types, the content shapes, and the
 * Astro-only helpers. Pieces import from "#brand/types.ts".
 *
 * Only types from core or defined here: this file sits in the registry's
 * `utils` item, which every piece depends on, so it imports no kit file.
 * Props types that live in a piece's own .astro file (SiteHeadProps,
 * SiteLayoutProps, NavBarProps, SiteFooterProps) are exported from the
 * barrel, `@hmziq/brand-astro/index.ts`.
 */

import type { HTMLAttributes, HTMLTag } from "astro/types";
import type { Tone } from "@hmziq/brand-core/tones";

// The vocabulary: DateInput, Picture, Link, NavItem, Social, Author, Newsletter, PostItem, TocItem, Channel...
export type * from "@hmziq/brand-core/vocabulary";
export type { FamilyEntry, FooterVariant, Site, SiteId, SiteInput } from "@hmziq/brand-core/site";
export type { LineIcon, SharePlatform, SocialGlyph, SocialPlatform, SocialPlatformInfo } from "@hmziq/brand-core/social";
export type { TypeRole, TypeSize } from "@hmziq/brand-core/recipes";
export type { ResolvedTheme, ThemeConfig, ThemeState } from "@hmziq/brand-core/theme";
export type { HeadFeed, HeadPage, HeadTwitter } from "@hmziq/brand-core/head";
export type { ConsentChoices } from "@hmziq/brand-core/consent";
export type { LegalDoc, LegalDocumentSection } from "@hmziq/brand-core/legal-page";
export type { NotFoundPageData } from "@hmziq/brand-core/not-found-page";
export type { ChangeGroup, ChangeItem, ChangeRelease, ChangeSpots } from "@hmziq/brand-core/changelog";
export type { PostArtKind } from "@hmziq/brand-core/motion/line-art";

/**
 * A piece's props on top of its root element's attributes: `class`, `id`,
 * `data-*` and `aria-*` spread onto the root. The piece's own props win over
 * an attribute of the same name.
 */
export type Root<Tag extends HTMLTag, P = {}> = P & Omit<HTMLAttributes<Tag>, keyof P | "children" | "slot">;

/** An Astro component passed as a prop (an icon, a custom piece). */
export type AstroPiece<P = any> = (props: P) => any;

/** A Lucide icon component, or a Simple Icons `{ path }` for another company's logo. */
export type ChannelIcon = ((props: Record<string, unknown>) => unknown) | { path: string };

/* Content shapes the blocks share. blocks/content/types.ts re-exports them under their old home. */

/** @deprecated Topic colors come from `site.topicTone(topic)`; pin them with `site.topics.tones`. */
export type TopicTone = (topic: string) => Tone | undefined;

/** A changelog group's kind ("Added", "Fixed", ...). Keep-a-Changelog kinds get their tone from core's `KIND_TONE`. */
export type ChangeKind = string;

export type PostBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "code"; text: string; lang?: "bash" | "json" | "python" | "rust" | "toml" | "typescript" | "text" }
  | { kind: "links"; items: { label: string; href: string; text: string }[] };

export type PostSection = { id: string; title: string; blocks: PostBlock[] };

export type DocsPage = { title: string; href: string };

/** The docs menu: groups of pages, the first group allowed no title. */
export type DocsMenu = readonly (readonly [title: string | null, pages: readonly DocsPage[]])[];

/** What a release's picture says under it: a Tag and a caption; `drawing` frames a line drawing at 16:10. */
export type ReleasePictureInfo = { tag: string; caption: string; drawing?: boolean };

export type SpotState = { current: string | null };

export type FaqItem = readonly [topic: string | undefined, question: string, answer: string];

export type InstallStep = {
  title: string;
  body: string;
  command?: string;
  commands?: readonly (readonly [manager: string, command: string])[];
};
