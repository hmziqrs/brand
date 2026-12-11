import { tokenizeComments } from "./comments.ts";

const attribute = /\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const literal = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
const apply = /@apply\s+([^;}]+)/g;

const blankInterpolation = (text: string) => text.replace(/\$\{[^}]*\}/g, (m) => " ".repeat(m.length));

export function blankComments(file: string, source: string) {
  let out = "";
  let from = 0;
  for (const { start, end } of tokenizeComments(file, source)) {
    out += source.slice(from, start) + source.slice(start, end).replace(/[^\n]/g, " ");
    from = end;
  }
  return out + source.slice(from);
}

function scanQuoted(source: string, open: number, quote: string): number {
  let j = open + 1;
  while (j < source.length && source[j] !== quote) {
    if (source[j] === "\\") j++;
    else if (quote !== "`" && source[j] === "\n") break;
    j++;
  }
  return j;
}

function balanced(source: string, open: number): { end: number; strings: { at: number; text: string }[] } {
  const pairs: Record<string, string> = { "{": "}", "(": ")", "[": "]" };
  const openChar = source[open] ?? "";
  const stack = [pairs[openChar] ?? ""];
  const strings: { at: number; text: string }[] = [];
  let i = open + 1;
  while (i < source.length && stack.length) {
    const c = source[i] ?? "";
    if (c === '"' || c === "'" || c === "`") {
      const j = scanQuoted(source, i, c);
      strings.push({ at: i + 1, text: source.slice(i + 1, j) });
      i = j + 1;
      continue;
    }
    if (c in pairs) stack.push(pairs[c] ?? "");
    else if (c === stack.at(-1)) stack.pop();
    i++;
  }
  return { end: i, strings };
}

export interface ClassList {
  at: number;
  text: string;
  kind: "attribute" | "group" | "literal" | "apply";
  parts: { at: number; text: string }[];
}

function attributeLists(source: string, covered: [number, number][], lists: ClassList[]) {
  for (const m of source.matchAll(attribute)) {
    const at = m.index ?? 0;
    covered.push([at, at + m[0].length]);
    const text = m[1] ?? m[2] ?? "";
    lists.push({ at, text, kind: "attribute", parts: [{ at: at + m[0].length - 1 - text.length, text }] });
  }
}

function groupLists(
  source: string,
  covered: [number, number][],
  inside: (at: number) => boolean,
  group: RegExp,
  lists: ClassList[],
) {
  for (const m of source.matchAll(group)) {
    const at = m.index ?? 0;
    if (inside(at)) continue;
    const { end, strings } = balanced(source, at + m[0].length - 1);
    covered.push([at, end]);
    const parts = strings.map((s) => ({ at: s.at, text: blankInterpolation(s.text) }));
    lists.push({ at, text: parts.map((p) => p.text).join(" "), kind: "group", parts });
  }
}

function literalLists(source: string, inside: (at: number) => boolean, lists: ClassList[]) {
  for (const m of source.matchAll(literal)) {
    const at = m.index ?? 0;
    if (inside(at)) continue;
    const text = blankInterpolation(m[1] ?? m[2] ?? m[3] ?? "");
    lists.push({ at, text, kind: "literal", parts: [{ at: at + 1, text }] });
  }
}

function applyLists(source: string, lists: ClassList[]) {
  for (const m of source.matchAll(apply)) {
    const at = m.index ?? 0;
    const body = m[1] ?? "";
    lists.push({ at, text: body, kind: "apply", parts: [{ at: at + m[0].length - body.length, text: body }] });
  }
}

export function splitToken(token: string): { utility: string; variants: string[] } {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const c = token[i];
    if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth = Math.max(0, depth - 1);
    else if (c === ":" && depth === 0) {
      parts.push(token.slice(start, i));
      start = i + 1;
    }
  }
  const utility = token.slice(start);
  return { utility, variants: parts.map((v) => v.replace(/\/.*/, "")) };
}

export function utilityOf(token: string): string {
  return splitToken(token).utility.replace(/^!/, "").replace(/!$/, "");
}

export function classLists(source: string, options: { calls?: readonly string[] } = {}): ClassList[] {
  const calls = options.calls ?? ["cn", "clsx", "cx", "twMerge", "twJoin", "tv"];
  const group = new RegExp(`\\b(?:class|className|class:list)\\s*=\\s*\\{|\\b(?:${calls.join("|")})\\s*\\(`, "g");
  const lists: ClassList[] = [];
  const covered: [number, number][] = [];
  const inside = (at: number) => covered.some(([s, e]) => at >= s && at < e);
  attributeLists(source, covered, lists);
  groupLists(source, covered, inside, group, lists);
  literalLists(source, inside, lists);
  applyLists(source, lists);
  return lists;
}
