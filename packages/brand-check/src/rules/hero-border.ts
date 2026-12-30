import { blankComments, classLists, utilityOf } from "../classes.ts";
import { lineAt } from "../files.ts";
import { readTagEnd } from "../markup.ts";
import type { Finding } from "../types.ts";

export const heroBorderMessage = "bottom border on a hero; delete it so the hero runs into the next section";

const heroTag = /<HeroShell(?![\w.:-])/g;
const bottomBorder = /^border(?:-[by])?(?:-(?:[1-9]\d*|px|\[\d[^\]]*\]))?$/;

export function heroBorder(file: string, source: string): Finding[] {
  if (!/\.(?:svelte|astro)$/.test(file) || !source.includes("<HeroShell")) return [];
  const clean = blankComments(file, source);
  const found: Finding[] = [];
  for (const match of clean.matchAll(heroTag)) {
    const start = match.index + match[0].length;
    const lists = classLists(clean.slice(start, readTagEnd(clean, start))).filter((list) => list.kind !== "literal");
    const tokens = lists
      .flatMap((list) => list.parts)
      .flatMap((part) => [...part.text.matchAll(/\S+/g)].map((m) => ({ text: m[0], at: start + part.at + m.index })));
    for (const token of tokens.filter(({ text }) => bottomBorder.test(utilityOf(text)))) {
      found.push({
        rule: "hero-border",
        file,
        line: lineAt(source, token.at),
        message: heroBorderMessage,
        snippet: `<HeroShell> ${token.text}`.slice(0, 140),
      });
    }
  }
  return found;
}
