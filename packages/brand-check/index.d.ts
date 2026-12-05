import type { Finding, HtmlOptions, HtmlRule, Rule, SourceOptions, SourceRule } from "./src/types.js"

export type { Finding, HtmlOptions, HtmlRule, Rule, SourceOptions, SourceRule }

/** Rules that run on source files (.ts, .tsx, .css, .astro, .svelte). */
export declare const sourceRules: readonly SourceRule[]
/** Rules that run on built .html files. */
export declare const htmlRules: readonly HtmlRule[]
export declare const allRules: readonly ["colors", "motion", "labels", "scale", "scale-names", "classes", "above-h1"]

/**
 * Runs the source rules on every source file under `roots` (folders or files).
 * Skips `node_modules` and dot folders. Honors `brand-check-ignore-next-line <rule>` comments.
 * Rejects with `code: "ENOENT"` and `missing: string[]` when a root does not exist.
 */
export declare function checkSource(roots: readonly string[], options?: SourceOptions): Promise<Finding[]>

/**
 * Runs the HTML rules on every .html file under `dir` (or on one .html file).
 * Elements with `data-brand-allow="<rule>"` are skipped for that rule.
 */
export declare function checkHtml(dir: string, options?: HtmlOptions): Promise<Finding[]>

/** True when one class list is a mono or spaced-out uppercase label. */
export declare function isLabel(classes: string): boolean
