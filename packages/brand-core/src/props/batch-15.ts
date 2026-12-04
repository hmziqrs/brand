export type BlogIndexProps = {
  topics: readonly string[];
  /** The page's h1; the `title` slot still works. */
  title?: string;
  /** The paragraph under the title; the `lede` slot still works. */
  lede?: string;
  /** The search field's label. Default: the site's `strings.topics.search`. */
  search?: string;
};

export type CatalogCardProps = {
  picked?: boolean;
};

export type CodeBlockProps = {
  code?: string;
  label?: string;
  /** Show a copy button. On by default; turn it off for code people only read. */
  copy?: boolean;
  langChip?: boolean;
};

export type CommandBarProps = {
  command: string;
  /** A Copy button on the right. Leave it off for commands people only read, like examples. */
  copy?: boolean;
};

export type CommandBoxProps = {
  command: string;
};

export type ContactDirectProps = {
  /** The person's two-letter mark. Default: the site config's author symbol; none shows no mark. */
  symbol?: string;
};

export type CornerRingsProps = {
  /** Same seed, same rings. */
  seed: string;
  /** The accent ring's color, e.g. the project's kind: "var(--teal)". */
  color?: string;
  quiet?: boolean;
};

export type DetailSectionProps = {
  title: string;
  description?: string;
  /** `default` or `destructive` (outline). */
  tone?: "default" | "destructive";
};
