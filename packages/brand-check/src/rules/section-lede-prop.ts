import { blankComments } from "../classes.ts";
import { lineAt } from "../files.ts";
import { readTagEnd } from "../markup.ts";
import type { Finding } from "../types.ts";

export const sectionLedePropMessage =
  "lede on a section heading; delete the prop, or move a fact readers need into the section body";

const sectionTag = /<(Section|SectionHead)\b/g;
const ledeProp = /(?:^|\s)(?:lede\s*=|\{\s*lede\s*\})/;
const pageHeading = /\bas\s*=\s*(?:"h1"|'h1'|\{\s*["']h1["']\s*\})/;

function importedFrom(source: string, name: string): string | undefined {
  const named = new RegExp(`\\bimport\\s+(?:${name}|\\{[^}]*\\b${name}\\b[^}]*\\})\\s+from\\s+["']([^"']+)["']`);
  return named.exec(source)?.[1];
}

export function sectionLedeProp(file: string, source: string): Finding[] {
  if (!/\.(?:svelte|astro)$/.test(file) || !source.includes("<Section") || !source.includes("lede")) return [];
  const clean = blankComments(file, source);
  const found: Finding[] = [];
  for (const match of clean.matchAll(sectionTag)) {
    const name = match[1] ?? "";
    const from = importedFrom(clean, name);
    if (from !== undefined && !/brand/i.test(from)) continue;
    const attrs = clean.slice(match.index + match[0].length, readTagEnd(clean, match.index + match[0].length));
    const prop = ledeProp.exec(attrs);
    if (prop === null || pageHeading.test(attrs)) continue;
    const at = match.index + match[0].length + prop.index + (/^\s/.test(prop[0]) ? 1 : 0);
    const line = lineAt(source, at);
    const text = source.slice(at).split("\n")[0] ?? "";
    found.push({
      rule: "section-lede-prop",
      file,
      line,
      message: sectionLedePropMessage,
      snippet: `<${name}> ${text.trim()}`.slice(0, 140),
    });
  }
  return found;
}
