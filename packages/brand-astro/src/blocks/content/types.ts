import type { Channel as CoreChannel, PostItem as CorePostItem } from "@hmziqrs/brand-core/vocabulary";
import type { ChannelIcon } from "#brand/types.ts";

export type { ChannelIcon };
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
} from "#brand/types.ts";
export type { TopicShelf } from "@hmziqrs/brand-core/vocabulary";
export type { Link as ReleaseLink } from "@hmziqrs/brand-core/vocabulary";
export type { ChangeItem, ChangeSpots, ChangeRelease as Release } from "@hmziqrs/brand-core/changelog";
/** @deprecated use KIND_TONE from @hmziqrs/brand-core/changelog */
export { KIND_TONE as kindTone } from "@hmziqrs/brand-core/changelog";

export type PostItem = CorePostItem;

export type Channel = CoreChannel<ChannelIcon>;
