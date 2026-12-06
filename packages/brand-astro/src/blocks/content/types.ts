import type { Channel as CoreChannel, PostItem as CorePostItem } from "@hmziq/brand-core/vocabulary";
import type { ChannelIcon } from "#brand/types.ts";

export type { ChannelIcon };
export type { ChangeKind, DocsMenu, DocsPage, FaqItem, InstallStep, PostBlock, PostSection, ReleasePictureInfo, SpotState, TopicTone } from "#brand/types.ts";
export type { TopicShelf } from "@hmziq/brand-core/vocabulary";
export type { Link as ReleaseLink } from "@hmziq/brand-core/vocabulary";
export type { ChangeItem, ChangeSpots, ChangeRelease as Release } from "@hmziq/brand-core/changelog";
/** @deprecated */
export { KIND_TONE as kindTone } from "@hmziq/brand-core/changelog";

export type PostItem = CorePostItem;

export type Channel = CoreChannel<ChannelIcon>;
