export type SourceRule = "colors" | "motion" | "labels" | "scale"
export type HtmlRule = "above-h1" | "labels"
export type Rule = SourceRule | HtmlRule

export interface Finding {
  rule: Rule
  /** Absolute path of the file. */
  file: string
  /** 1-based line, when the rule knows it. */
  line?: number
  message: string
  /** The offending class string, utility, color or text. */
  snippet: string
  /** Nearest ancestor `data-slot` (HTML rules). */
  slot?: string
}

export interface SourceOptions {
  /** Default: every source rule. */
  rules?: readonly Rule[]
  /**
   * Files to skip. Globs relative to `cwd` (or absolute), gitignore style: a later `!glob` takes files back in.
   * A function gets the absolute path.
   */
  exempt?: readonly string[] | ((file: string) => boolean)
  /** Base for relative roots and globs. Default `process.cwd()`. */
  cwd?: string
}

export interface HtmlOptions {
  /** Default: every HTML rule. */
  rules?: readonly Rule[]
  exempt?: readonly string[] | ((file: string) => boolean)
  cwd?: string
}
