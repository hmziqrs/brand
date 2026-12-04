import type { ChangeRelease } from "../changelog";

export type ReleaseFiltersProps = {
  releases: ChangeRelease[];
  /** The picked kind, the strings' "All" (topics.all) for every kind. */
  kind?: string;
  query?: string;
  folds?: number;
  open?: boolean;
  /** The search box's label. Default: the site's `strings.changelog.search`. */
  search?: string;
};

