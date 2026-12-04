import type { CvData } from "../cv-page";

export type BulletsProps = {
  items: string[];
};

export type CheckListProps = {
  items: string[];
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

export type CvPageProps = {
  data: CvData;
};
