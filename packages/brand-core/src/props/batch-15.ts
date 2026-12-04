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
