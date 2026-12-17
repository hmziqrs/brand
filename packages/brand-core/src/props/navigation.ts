import type { TocItem } from "../vocabulary.ts";

export type RailDriver = "route" | "scrollspy" | "static";

export type RailItemData = TocItem & {
  href?: string;
  badge?: string;
  external?: boolean;
  children?: readonly RailItemData[];
  itemAttrs?: Record<string, string>;
  linkAttrs?: Record<string, string>;
};

export type RailGroupData = {
  title?: string;
  badge?: string;
  collapsible?: boolean;
  items: readonly RailItemData[];
};

export type RailLabels = {
  external: string;
  expandGroup: (name: string) => string;
  collapseGroup: (name: string) => string;
  noMatch: (query: string) => string;
};

export type RailProps = {
  items?: readonly RailItemData[];
  groups?: readonly RailGroupData[];
  driver?: RailDriver;
  current?: string;
  numbered?: boolean;
  marker?: boolean;
  filter?: string;
  label?: string;
  "data-slot"?: string;
  labels?: Partial<RailLabels>;
};

export type RailGroupProps = {
  title?: string;
  badge?: string;
};

export type RailItemProps = {
  item: RailItemData;
  driver?: RailDriver;
  current?: string;
  index?: number;
  numbered?: boolean;
  collapsible?: boolean;
  open?: boolean;
  listId?: string;
  labels?: Partial<RailLabels>;
};
