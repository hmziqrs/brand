export type SourceRule = "colors" | "motion" | "labels" | "scale" | "scale-names" | "classes" | "comments" | "suppressions"
export type HtmlRule = "above-h1" | "labels"
export type Rule = SourceRule | HtmlRule

export interface Finding {
  rule: Rule
  file: string
  line?: number
  message: string
  snippet: string
  slot?: string
}

export interface Comment {
  kind: "line" | "block" | "html" | "shebang"
  start: number
  end: number
  line: number
  text: string
}

export interface GateContext {
  previous?: string
  bin: boolean
}

export interface SourceOptions {
  rules?: readonly Rule[]
  exempt?: readonly string[] | ((file: string) => boolean)
  cwd?: string
  stylesheet?: string | readonly string[]
  defines?: readonly string[]
  since?: string
}

export interface HtmlOptions {
  rules?: readonly Rule[]
  exempt?: readonly string[] | ((file: string) => boolean)
  cwd?: string
}
