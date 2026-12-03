import type { Channel as CoreChannel, PostItem as CorePostItem } from "@hmziq/brand-core/vocabulary";
import type { ChannelIcon } from "#brand/types.ts";

/*
 * The content blocks' types, kept here for back-compat. Shapes shared with
 * other blocks come from core's vocabulary and changelog; the kit's own live in
 * #brand/types.ts.
 */

export type { ChannelIcon };
export type { ChangeKind, DocsMenu, DocsPage, FaqItem, InstallStep, PostBlock, PostSection, ReleasePictureInfo, SpotState, TopicTone } from "#brand/types.ts";
export type { TopicShelf } from "@hmziq/brand-core/vocabulary";
/** A closing link under a changelog: the first is the primary button; `external` opens in a new tab with an arrow. */
export type { Link as ReleaseLink } from "@hmziq/brand-core/vocabulary";
export type { ChangeItem, ChangeSpots, ChangeRelease as Release } from "@hmziq/brand-core/changelog";
/** @deprecated Use `KIND_TONE` from `@hmziq/brand-core/changelog`. */
export { KIND_TONE as kindTone } from "@hmziq/brand-core/changelog";

/**
 * One post in a list: core's `PostItem`. `date` and `updated` take a Date or
 * a string; a string that isn't an ISO date prints as written.
 */
export type PostItem = CorePostItem;

/** One contact channel, with a Lucide icon or a Simple Icons `{ path }`. */
export type Channel = CoreChannel<ChannelIcon>;
