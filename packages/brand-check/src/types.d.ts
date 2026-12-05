export type SourceRule = "colors" | "motion" | "labels" | "scale" | "scale-names" | "classes"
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
  /**
   * The site's Tailwind entry stylesheet (or several, imported in order). Required by the `classes` rule,
   * which runs by default only when this is set. Tailwind v4 must resolve from the first one.
   */
  stylesheet?: string | readonly string[]
  /** More folders or files whose CSS selectors count as defined classes for the `classes` rule. */
  defines?: readonly string[]
}

export interface HtmlOptions {
  /** Default: every HTML rule. */
  rules?: readonly Rule[]
  exempt?: readonly string[] | ((file: string) => boolean)
  cwd?: string
}
