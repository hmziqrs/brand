export type StatCardProps = {
  label: string;
  /** Already formatted: "48,210", "42.1%", "1.8 s". */
  value: string;
  hint?: string;
  href?: string;
  status?: "pending" | "error" | "success";
  /** With no JavaScript, "Try again" is a link: the same URL, asked for again. */
  retryHref?: string;
};

export type SummaryBoxProps = {
  /** The box's name, with a ring before it: "TL;DR", "The short version". */
  label?: string;
};

export type TablePaginationProps = {
  /** 1-based. */
  page: number;
  pageSize: number;
  total: number;
  pageHref: (page: number) => string;
  /** Offered as the page size, submitted as per_page. */
  pageSizes?: number[];
  navLabel?: string;
};

