export type { ChangeKind, DocsMenu, DocsPage, FaqItem, InstallStep, PostBlock, PostSection, ReleasePictureInfo, SpotState, TopicTone } from "@hmziq/brand-core/data";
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
