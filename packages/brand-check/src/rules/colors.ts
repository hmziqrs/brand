import { blankComments } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";

const property =
  "(?:bg|text|border(?:-[xytrbls])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder)";
const tailwindHues =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const named =
  "aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen";

export const patterns: readonly [RegExp, string][] = [
  [
    new RegExp(`\\b${property}-(?:${tailwindHues})-\\d{2,3}\\b`),
    "Tailwind's numbered palette; use a theme color (text-green, bg-muted …)",
  ],
  [
    new RegExp(
      `\\b${property}-\\[(?:color:)?(?:#|rgb|hsl|hwb|oklch|oklab|lab|lch|color\\(|color-mix|(?:${named})(?![\\w-]))`,
    ),
    "a color typed in by hand; use a theme color",
  ],
  [new RegExp(`(?<!-)\\b${property}-(?:black|white)\\b(?!-)`), "black or white; use foreground / background"],
  [
    /(?<!href\s*=\s*\{?\s*)(?<![/\w])["'`\s(:]#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b(?![\w-])/i,
    "a hex color; use a theme color",
  ],
  [/["'`](?:rgba?|hsla?|hwb|oklch|oklab|lab|lch)\(\s*[\d.][^"'`)]*\)?/, "a color typed in by hand; use a theme color"],
];

const cssMessage = "a color typed in by hand in CSS; use a theme variable (var(--primary), var(--muted-foreground) …)";
const colorFunction = /(?<![\w-])(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\((?!\s*from\s+var\()/i;
const NAMED_COLORS = new Set(named.split("|"));
const wordToken = /(?<![\w-])([a-zA-Z]+)(?![\w-])/g;
const colorProperty =
  /^(?:--[\w-]+|color|background(?:-color|-image)?|border(?:-[a-z-]+)?|outline(?:-color)?|fill|stroke|stop-color|flood-color|lighting-color|box-shadow|text-shadow|text-decoration(?:-color)?|caret-color|accent-color|column-rule(?:-color)?|scrollbar-color|filter|-webkit-text-fill-color|-webkit-text-stroke(?:-color)?)$/i;
const declaration = /(?<![\w-])(--[\w-]+|-?[a-z][a-z-]*)\s*:\s*([^;{}]+)(?=[;}]|$)/g;
const style = /<style\b[^>]*>([\s\S]*?)<\/style>/g;
const styleAttribute = /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

function hasNamedColor(value: string): boolean {
  wordToken.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = wordToken.exec(value)) !== null) {
    if (NAMED_COLORS.has((m[1] ?? "").toLowerCase())) return true;
  }
  return false;
}

export function cssRegions(file: string, text: string) {
  if (file.endsWith(".css")) return [{ at: 0, body: text }];
  if (/\.tsx?$/.test(file)) return [];
  const hasStyleTag = text.includes("<style");
  const hasStyleAttr = text.includes("style=");
  if (!hasStyleTag && !hasStyleAttr) return [];
  const out: { at: number; body: string }[] = [];
  if (hasStyleTag) {
    for (const m of text.matchAll(style)) {
      const body = m[1] ?? "";
      out.push({ at: (m.index ?? 0) + m[0].indexOf(body), body });
    }
  }
  if (hasStyleAttr) {
    for (const m of text.matchAll(styleAttribute)) {
      const body = m[1] ?? m[2] ?? "";
      out.push({ at: (m.index ?? 0) + m[0].length - 1 - body.length, body });
    }
  }
  return out;
}

function blankPrint(text: string) {
  if (!text.includes("@media")) return text;
  const parts: string[] = [];
  let cursor = 0;
  for (const m of text.matchAll(/@media\s+print\s*\{/g)) {
    const start = m.index ?? 0;
    if (start < cursor) continue;
    let depth = 1;
    let i = start + m[0].length;
    while (i < text.length && depth) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}") depth--;
      i++;
    }
    parts.push(text.slice(cursor, start), text.slice(start, i).replace(/[^\n]/g, " "));
    cursor = i;
  }
  if (cursor === 0) return text;
  parts.push(text.slice(cursor));
  return parts.join("");
}

export function colors(file: string, source: string): Finding[] {
  const clean = blankComments(file, source);
  const found: Finding[] = [];
  clean.split("\n").forEach((line, i) => {
    for (const [pattern, message] of patterns) {
      const m = line.match(pattern);
      if (m) found.push({ rule: "colors", file, line: i + 1, message, snippet: m[0].trim() });
    }
  });
  const seenLines = new Set<number>();
  for (const { at, body } of cssRegions(file, blankPrint(clean))) {
    for (const m of body.matchAll(declaration)) {
      const prop = m[1] ?? "";
      const rawVal = m[2] ?? "";
      if (!colorProperty.test(prop)) continue;
      const value = rawVal.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, "");
      if (!colorFunction.test(value) && !hasNamedColor(value)) continue;
      const line = lineAt(source, at + (m.index ?? 0));
      if (seenLines.has(line)) continue;
      seenLines.add(line);
      found.push({
        rule: "colors",
        file,
        line,
        message: cssMessage,
        snippet: `${prop}: ${rawVal.replace(/\s+/g, " ").trim()}`,
      });
    }
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}
