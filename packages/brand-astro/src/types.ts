export type { ChangeKind, DocsMenu, DocsPage, FaqItem, InstallStep, PostBlock, PostSection, ReleasePictureInfo, SpotState, TopicTone } from "@hmziq/brand-core/data";

import type { HTMLAttributes, HTMLTag } from "astro/types";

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

export type Root<Tag extends HTMLTag, P = object> = P & Omit<HTMLAttributes<Tag>, keyof P | "children" | "slot">;

export type AstroPiece<P = unknown> = (props: P) => unknown;

export type ChannelIcon = ((props: Record<string, unknown>) => unknown) | { path: string };

