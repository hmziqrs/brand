export type {
  ChangeKind,
  DocsMenu,
  DocsPage,
  FaqItem,
  InstallStep,
  PostBlock,
  PostSection,
  ReleasePictureInfo,
  SpotState,
  TopicTone,
} from "@hmziqrs/brand-core/data";

import type { HTMLAttributes, HTMLTag } from "astro/types";

export type * from "@hmziqrs/brand-core/vocabulary";
export type { FamilyEntry, FooterVariant, Site, SiteId, SiteInput } from "@hmziqrs/brand-core/site";
export type {
  LineIcon,
  SharePlatform,
  SocialGlyph,
  SocialPlatform,
  SocialPlatformInfo,
} from "@hmziqrs/brand-core/social";
export type { TypeRole, TypeSize } from "@hmziqrs/brand-core/recipes";
export type { ResolvedTheme, ThemeConfig, ThemeState } from "@hmziqrs/brand-core/theme";
export type { HeadFeed, HeadPage, HeadTwitter } from "@hmziqrs/brand-core/head";
export type { ConsentChoices } from "@hmziqrs/brand-core/consent";
export type { LegalDoc, LegalDocumentSection } from "@hmziqrs/brand-core/legal-page";
export type { NotFoundPageData } from "@hmziqrs/brand-core/not-found-page";
export type { ChangeGroup, ChangeItem, ChangeRelease, ChangeSpots } from "@hmziqrs/brand-core/changelog";
export type { PostArtKind } from "@hmziqrs/brand-core/motion/line-art";

export type Root<Tag extends HTMLTag, P = object> = P & Omit<HTMLAttributes<Tag>, keyof P | "children" | "slot">;

export type AstroPiece<P = unknown> = (props: P) => unknown;

export type ChannelIcon = ((props: Record<string, unknown>) => unknown) | { path: string };
