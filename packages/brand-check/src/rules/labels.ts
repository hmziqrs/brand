import { blankComments, classLists, utilityOf } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";

export const message = "mono or spaced-out uppercase label; use type.label or type.small (sentence case, no mono)";

const spacesOut = (utility: string) =>
  utility.startsWith("tracking-") &&
  !/^tracking-(?:tight|tighter|normal|\[-[^\]]*\]|\(-[^)]*\))$/.test(utility) &&
  !utility.startsWith("-tracking-");

export function isLabel(classes: string) {
  if (!classes.includes("uppercase")) return false;
  const utilities = classes.split(/\s+/).filter(Boolean).map(utilityOf);
  if (!utilities.includes("uppercase")) return false;
  return utilities.some((u) => u === "font-mono" || spacesOut(u));
}

export const snippetOf = (classes: string) => {
  const text = classes.replace(/\s+/g, " ").trim();
  return text.length > 140 ? `${text.slice(0, 137)}...` : text;
};

export const fallbackMessage =
  "English text as a fallback; render a brandkit message and let a labels prop override it";

const fallback = /(\?\?|\|\|)\s*(["'`])((?:[^"'`\\\n]|\\.)*)\2/g;
const englishText = /^[A-Z][a-z]*(?:[ ,]+[A-Za-z][a-z']*)*[.!?]?$/;
const placeholder = /\$\{[^}]*\}|\{[^}]*\}/g;

export function fallbacks(file: string, source: string, seen = new Set<number>()): Finding[] {
  if (!source.includes("??") && !source.includes("||")) return [];
  const found: Finding[] = [];
  for (const match of blankComments(file, source).matchAll(fallback)) {
    const text = (match[3] ?? "").replace(placeholder, "x");
    if (!englishText.test(text)) continue;
    const at = match.index ?? 0;
    const line = lineAt(source, at);
    if (seen.has(line)) continue;
    seen.add(line);
    found.push({ rule: "labels", file, line, message: fallbackMessage, snippet: snippetOf(match[0]) });
  }
  return found;
}

const kitComponent = /(?:^|\/)packages\/brand-(?:astro\/src|svelte\/src\/lib)\//;
const testFile = /\.(?:test|spec)\.[cm]?[jt]sx?$|\.(?:test|spec)\.(?:astro|svelte)$/;

export function labels(file: string, source: string): Finding[] {
  const inKit = kitComponent.test(file.replace(/\\/g, "/")) && !testFile.test(file);
  const hasUppercase = source.includes("uppercase");
  if (!hasUppercase && !inKit) return [];
  const found: Finding[] = [];
  const seen = new Set<number>();
  const report = (at: number, classes: string) => {
    const line = lineAt(source, at);
    if (seen.has(line)) return;
    seen.add(line);
    found.push({ rule: "labels", file, line, message, snippet: snippetOf(classes) });
  };

  if (hasUppercase) {
    for (const list of classLists(blankComments(file, source))) {
      if (isLabel(list.text)) report(list.at, list.text);
    }
  }
  if (inKit) found.push(...fallbacks(file, source, seen));
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}
