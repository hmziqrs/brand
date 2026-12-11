import type { HtmlRule, SourceRule } from "./types.ts";

export const sourceRules: readonly SourceRule[] = [
  "colors",
  "motion",
  "labels",
  "scale",
  "scale-names",
  "classes",
  "comments",
  "suppressions",
];
export const optInRules: readonly SourceRule[] = ["comments"];
export const htmlRules: readonly HtmlRule[] = ["above-h1", "labels"];
export const allRules = [
  "colors",
  "motion",
  "labels",
  "scale",
  "scale-names",
  "classes",
  "comments",
  "suppressions",
  "above-h1",
] as const;
