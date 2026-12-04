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
