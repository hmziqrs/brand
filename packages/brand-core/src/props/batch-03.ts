import type { CvData } from "../cv-page";

export type BulletsProps = {
  items: string[];
};

export type CheckListProps = {
  items: string[];
};

export type CodeLinesProps = {
  code: string;
};

export type CollectionToolbarProps = {
  /** The search: its input is named "q". Typing navigates once it pauses. */
  search?: { value: string; label: string; placeholder?: string };
  clearFiltersHref?: string;
  busy?: boolean;
};

export type CommandProps = {
  command: string;
};

export type ContactChannelsProps = {
  /** One line under the channels, with a ring. */
  note?: string;
  variant?: "list" | "cards";
  cols?: 2 | 4;
};

export type CvPageProps = {
  data: CvData;
};
