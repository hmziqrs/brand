import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";

export const message = "text above the page's h1; a page opens with its h1";

const markupFile = /\.(?:svelte|astro)$/;
const banned = `${["eye", "brow"].join("")}|${["kick", "er"].join("")}`;
const preHeadingTag = new RegExp(`<(?:${banned})\\b[^>]*>`, "gi");
const preHeadingPropName = new RegExp(`\\b(?:${banned})\\s*=`, "i");
const componentTagStart = /<[A-Z][\w.]*\b/g;
const h1Tag = /<h1\b/i;

function readTagEnd(src: string, from: number): number {
  let quote = "";
  let braces = 0;
  for (let i = from; i < src.length; i++) {
    const c = src[i] ?? "";
    if (quote !== "") {
      if (c === quote) quote = "";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") braces++;
    else if (c === "}") braces = Math.max(0, braces - 1);
    else if (c === ">" && braces === 0) return i + 1;
  }
  return src.length;
}

function stripNonMarkup(source: string): string {
  return source
    .replace(/^---[\s\S]*?---/, (m) => " ".repeat(m.length))
    .replace(/<(script|style|head|svelte:head)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => " ".repeat(m.length))
    .replace(/<!--[\s\S]*?-->/g, (m) => " ".repeat(m.length))
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, (m) => " ".repeat(m.length));
}

export function aboveH1Source(file: string, source: string): Finding[] {
  if (!markupFile.test(file)) return [];
  const cleaned = stripNonMarkup(source);
  const h1 = h1Tag.exec(cleaned);
  const scope = h1 ? cleaned.slice(0, h1.index) : cleaned;
  const found: Finding[] = [];
  const seen = new Set<number>();
  const report = (at: number, snippet: string) => {
    const line = lineAt(source, at);
    if (seen.has(line)) return;
    seen.add(line);
    found.push({ rule: "above-h1", file, line, message, snippet: snippet.trim().slice(0, 140) });
  };

  for (const match of scope.matchAll(componentTagStart)) {
    const end = readTagEnd(scope, match.index + match[0].length);
    const rawTag = source.slice(match.index, end);
    if (preHeadingPropName.test(rawTag)) report(match.index, rawTag);
  }

  if (h1) {
    for (const match of scope.matchAll(preHeadingTag)) {
      report(match.index, source.slice(match.index, match.index + match[0].length));
    }
  }

  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}
