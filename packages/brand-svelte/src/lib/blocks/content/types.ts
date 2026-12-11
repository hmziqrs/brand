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
import type { Component } from "svelte";
import type { Channel as CoreChannel } from "@hmziqrs/brand-core/vocabulary";

export type { TopicShelf } from "@hmziqrs/brand-core/vocabulary";
export type { Link as ReleaseLink } from "@hmziqrs/brand-core/vocabulary";
export type { ChangeItem, ChangeSpots, ChangeRelease as Release } from "@hmziqrs/brand-core/changelog";
/** @deprecated use KIND_TONE from @hmziqrs/brand-core/changelog */
export { KIND_TONE as kindTone } from "@hmziqrs/brand-core/changelog";

export type { PostItem } from "@hmziqrs/brand-core/vocabulary";

export type LegalBlock =
  | readonly ["p" | "caps", string]
  | readonly ["ul", string[]]
  | readonly ["defs", [term: string, text: string][]];

export type LegalDoc = {
  title: string;
  updated: string;
  short: string;
  sections: readonly (readonly [title: string, ...blocks: readonly LegalBlock[]])[];
};

export type ChannelIcon = Component<{ class?: string }> | { path: string };

export type Channel = CoreChannel<ChannelIcon>;
