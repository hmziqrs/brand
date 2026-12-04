import type { AuthProvider, Crumb, RowActionItem } from "../data";
import type { ThemeMode } from "../theme";

export type AppPageProps = {
  width?: "default" | "narrow";
};

export type AppTableFrameProps = {
  stickyFirstColumn?: boolean;
};

export type AuthLayoutProps = {
  variant?: "centered" | "split";
  title: string;
  description?: string;
};

export type CollectionToolbarProps = {
  /** The search: its input is named "q". Typing navigates once it pauses. */
  search?: { value: string; label: string; placeholder?: string };
  clearFiltersHref?: string;
  busy?: boolean;
};

export type DataStateProps = {
  status: "pending" | "error" | "success";
  isEmpty?: boolean;
  /** Nothing shows while pending has lasted under this long. */
  delay?: number;
  loadingLabel?: string;
};

export type DetailListProps = {
  /** `rows`: label left of value, stacked below sm. `grid`: label above value. */
  layout?: "rows" | "grid";
  /** The grid's columns from sm: 2 (default) or 3. */
  columns?: 2 | 3;
};

export type ForgotPasswordFormProps = {
  pending?: boolean;
  sentTo?: string;
  /** Seconds. */
  resendAfter?: number;
  links: { signIn: string };
};

export type FormActionsProps = {
  dirty: boolean;
  pending: boolean;
  /** Shows "Saved" for four seconds after a successful save. */
  saved?: boolean;
  error?: string;
  submitLabel?: string;
  /** The id of the form Save submits, when the footer sits outside it (RecordSheet). */
  form?: string;
};

export type MetricTrendProps = {
  /** A fraction: 0.12 means +12%. */
  change: number;
  /** Which direction is the good one. "neither" is always grey. */
  good?: "up" | "down" | "neither";
  /** How the change is written: a share (×100, "%"), whole points, or a plain number. */
  format?: "percent" | "points" | "number";
  comparison?: string;
};

export type NoResultsProps = {
  query?: string;
  filtered?: boolean;
  clearHref: string;
  noun?: string;
};

export type ResetPasswordFormProps = {
  pending?: boolean;
  status?: "ready" | "expired" | "invalid" | "done";
  links: { forgotPassword: string; signIn: string };
};

export type SignInFormProps = {
  pending?: boolean;
  values?: { email?: string };
  links: { signUp?: string; forgotPassword?: string };
};

export type SignUpFormProps = {
  pending?: boolean;
  values?: { name?: string; email?: string };
  links: { signIn?: string; terms?: string; privacy?: string };
};

export type SkeletonDetailsProps = {
  rows?: number;
};

export type SkeletonStatsProps = {
  count?: number;
};

export type SkeletonTableProps = {
  rows?: number;
  columns?: string[];
};

export type SkeletonTextProps = {
  lines?: number;
};

export type SortableHeadProps = {
  label: string;
  sorted?: false | "asc" | "desc";
  href: string;
};

export type SortMenuProps = {
  options: { value: string; label: string }[];
  /** The current sort as the URL spells it, e.g. "-last_active". */
  value: string;
  hrefFor: (sort: string) => string;
  label?: string;
};

export type StatGridProps = {
  columns?: 2 | 3 | 4;
};

export type TableSkeletonRowsProps = {
  rows?: number;
  /** Column widths, e.g. ["40%", "20%", "20%", "20%"]. */
  columns: string[];
};

export type TableStateRowProps = {
  colSpan: number;
};

export type UsageMeterProps = {
  label: string;
  used: number;
  /** null means no limit: just the count, no meter role. */
  limit: number | null;
  unit: string;
  /** For number formatting; fixed so the server and the browser agree. */
  locale?: string;
  resetsOn?: string;
  variant?: "bar" | "ring";
  /** The share (0–1) the warning color starts at. */
  warnAt?: number;
  limitMessage?: string;
};

export type VerifyEmailProps = {
  email: string;
  status?: "sent" | "verifying" | "verified" | "expired";
  pending?: boolean;
  /** Seconds. */
  resendAfter?: number;
  /** The code's length; default 6. */
  codeLength?: number;
  continueHref?: string;
};

export type WorkspaceSwitcherProps = {
  currentId: string;
  createHref?: string;
};

export type AppShellProps = {
  currentPath: string;
  layout?: "sidebar" | "top";
  /** The sidebar's remembered state, read from the sidebar cookie by the page. */
  open?: boolean;
};

export type DetailSectionProps = {
  title: string;
  description?: string;
  /** `default` or `destructive` (outline). */
  tone?: "default" | "destructive";
};

export type FilterChipProps = {
  label: string;
  /** The URL param the filter writes: "role". */
  name: string;
  options: { value: string; label: string; count?: number }[];
  value: string[];
  multiple?: boolean;
  /** A searchable list; defaults to on over eight options. */
  searchable?: boolean;
  removeHref: string;
};

export type RecordSheetProps = {
  title: string;
  description?: string;
  dirty: boolean;
  pending: boolean;
  error?: string;
  submitLabel?: string;
  /** The id of the page's <form> in the body; the footer's Save submits it. */
  formId: string;
};

export type SettingRowProps = {
  label: string;
  description?: string;
  for?: string;
  /** `horizontal` puts the label beside the control; `vertical` stacks it above. */
  orientation?: "horizontal" | "vertical";
  error?: string;
  status?: "idle" | "saving" | "saved" | "error";
};

export type SettingsSectionProps = {
  title: string;
  description?: string;
  /** `default` or `destructive` (outline). */
  tone?: "default" | "destructive";
};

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

export type EmptyStateProps = {
  /** `icon` or `rings`. */
  art?: "icon" | "rings";
  seed?: string;
  title: string;
  /** The title's element: a heading when the empty state is a section of its own, a paragraph inside a card. */
  as?: "h2" | "h3" | "p";
  /** One or two sentences under the title. For a sentence with a link in it, use the `lede` slot instead. */
  lede?: string;
  /** @deprecated Use `lede`. */
  description?: string;
  /** `page`, `section`, or `compact`. */
  size?: "page" | "section" | "compact";
};

export type RowCheckboxProps = {
  checked?: boolean;
  label: string;
};

export type SelectAllCheckboxProps = {
  checked?: boolean;
  indeterminate?: boolean;
  label?: string;
};

export type ErrorStateProps = {
  kind?: "failed" | "offline" | "denied" | "not-found";
  title?: string;
  description?: string;
  /** With no JavaScript, "Try again" is a link: the same URL, asked for again. */
  retryHref?: string;
  /** Adds a "Try again" button the page drives; it bubbles a `retry` event from the root. */
  retry?: boolean;
  retrying?: boolean;
  details?: string;
  /** `page`, `section`, or `compact` (a slot in a card). */
  size?: "page" | "section" | "compact";
};

export type AppPageHeaderProps = {
  title: string;
  description?: string;
  /** The last crumb is the current page, with no href. */
  breadcrumbs?: Crumb[];
  back?: { label: string; href: string };
  tabs?: { label: string; href: string; count?: number }[];
  currentPath?: string;
  tabsLabel?: string;
};

export type RowActionsProps = {
  label: string;
  items: RowActionItem[];
};

export type SkeletonSettingsProps = {
  /** A row count, or one descriptor per row (its description lines). */
  rows?: number | { description?: [number, number] }[];
  /** [lines below sm, lines from lg]. */
  description?: [number, number];
  orientation?: "vertical" | "horizontal";
  control?: "field" | "switch" | "button";
  footer?: boolean;
};

export type ConfirmActionProps = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "destructive" | "default";
  /** The reader must type this exactly to enable the confirm button. */
  confirmText?: string;
  successMessage?: string;
  /** Starts open. Svelte binds it; Astro opens the dialog on first render. */
  open?: boolean;
};

export type BulkActionBarProps = {
  count: number;
  total?: number;
  /** Every selectable id behind `total`. Without it, "Select all N" selects only the rendered rows. */
  allIds?: readonly string[];
};

export type UserMenuProps = {
  user: { name: string; email: string; avatarUrl?: string };
  theme?: ThemeMode;
  /** Adds a Theme submenu. Picking a theme sets the site theme and reports it. */
  themeChoice?: boolean;
};

export type ProviderButtonsProps = {
  providers: AuthProvider[];
};

export type PasswordInputProps = {
  /** The field's text. Svelte binds it both ways; Astro renders it as the starting value. */
  value?: string;
};
