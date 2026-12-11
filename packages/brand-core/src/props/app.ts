import type { AuthProvider, Crumb, RowActionItem } from "../data.ts";
import type { ThemeMode } from "../theme.ts";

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
  search?: { value: string; label: string; placeholder?: string };
  clearFiltersHref?: string;
  busy?: boolean;
};

export type DataStateProps = {
  status: "pending" | "error" | "success";
  isEmpty?: boolean;
  delay?: number;
  loadingLabel?: string;
};

export type DetailListProps = {
  layout?: "rows" | "grid";
  columns?: 2 | 3;
};

export type ForgotPasswordFormProps = {
  pending?: boolean;
  sentTo?: string;
  resendAfter?: number;
  links: { signIn: string };
};

export type FormActionsProps = {
  dirty: boolean;
  pending: boolean;
  saved?: boolean;
  error?: string;
  submitLabel?: string;
  form?: string;
};

export type MetricTrendProps = {
  change: number;
  good?: "up" | "down" | "neither";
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
  value: string;
  hrefFor: (sort: string) => string;
  label?: string;
};

export type StatGridProps = {
  columns?: 2 | 3 | 4;
};

export type TableSkeletonRowsProps = {
  rows?: number;
  columns: string[];
};

export type TableStateRowProps = {
  colSpan: number;
};

export type UsageMeterProps = {
  label: string;
  used: number;
  limit: number | null;
  unit: string;
  locale?: string;
  resetsOn?: string;
  variant?: "bar" | "ring";
  warnAt?: number;
  limitMessage?: string;
};

export type VerifyEmailProps = {
  email: string;
  status?: "sent" | "verifying" | "verified" | "expired";
  pending?: boolean;
  resendAfter?: number;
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
  open?: boolean;
};

export type DetailSectionProps = {
  title: string;
  description?: string;
  tone?: "default" | "destructive";
};

export type FilterChipProps = {
  label: string;
  name: string;
  options: { value: string; label: string; count?: number }[];
  value: string[];
  multiple?: boolean;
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
  formId: string;
};

export type SettingRowProps = {
  label: string;
  description?: string;
  for?: string;
  orientation?: "horizontal" | "vertical";
  error?: string;
  status?: "idle" | "saving" | "saved" | "error";
};

export type SettingsSectionProps = {
  title: string;
  description?: string;
  tone?: "default" | "destructive";
};

export type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  href?: string;
  status?: "pending" | "error" | "success";
  retryHref?: string;
};

export type TablePaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  pageHref: (page: number) => string;
  pageSizes?: number[];
  navLabel?: string;
};

export type EmptyStateProps = {
  art?: "icon" | "rings";
  seed?: string;
  title: string;
  as?: "h2" | "h3" | "p";
  lede?: string;
  description?: string;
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
  retryHref?: string;
  retry?: boolean;
  retrying?: boolean;
  details?: string;
  size?: "page" | "section" | "compact";
};

export type AppPageHeaderProps = {
  title: string;
  description?: string;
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
  rows?: number | { description?: [number, number] }[];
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
  confirmText?: string;
  successMessage?: string;
  open?: boolean;
};

export type BulkActionBarProps = {
  count: number;
  total?: number;
  allIds?: readonly string[];
};

export type UserMenuProps = {
  user: { name: string; email: string; avatarUrl?: string };
  theme?: ThemeMode;
  themeChoice?: boolean;
};

export type ProviderButtonsProps = {
  providers: AuthProvider[];
};

export type PasswordInputProps = {
  value?: string;
};
