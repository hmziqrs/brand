import { tokenizeComments } from "./comments.ts";

const attribute = /\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const literal = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
const apply = /@apply\s+([^;}]+)/g;

const blankInterpolation = (text: string) =>
  text.includes("${") ? text.replace(/\$\{[^}]*\}/g, (m) => " ".repeat(m.length)) : text;

const MAX_BLANK_CACHE = 64;
const blankCache = new Map<string, { source: string; clean: string }>();

export function blankComments(file: string, source: string) {
  const found = tokenizeComments(file, source);
  if (found.length === 0) return source;
  const cached = blankCache.get(file);
  if (cached?.source === source) return cached.clean;
  const parts: string[] = [];
  let from = 0;
  for (const { start, end } of found) {
    parts.push(source.slice(from, start), source.slice(start, end).replace(/[^\n]/g, " "));
    from = end;
  }
  parts.push(source.slice(from));
  const clean = parts.join("");
  if (blankCache.size >= MAX_BLANK_CACHE) {
    const oldest = blankCache.keys().next();
    if (!oldest.done) blankCache.delete(oldest.value);
  }
  blankCache.set(file, { source, clean });
  return clean;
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

const DEFAULT_CALLS = ["cn", "clsx", "cx", "twMerge", "twJoin", "tv"];
const DEFAULT_GROUP = new RegExp(
  `\\b(?:class|className|class:list)\\s*=\\s*\\{|\\b(?:${DEFAULT_CALLS.join("|")})\\s*\\(`,
  "g",
);
const MAX_CLASSLIST_CACHE = 64;
const classListCache = new Map<string, ClassList[]>();

function trimBang(text: string): string {
  let start = 0;
  let end = text.length;
  if (start < end && text.charCodeAt(start) === 33) start++;
  if (end > start && text.charCodeAt(end - 1) === 33) end--;
  return start === 0 && end === text.length ? text : text.slice(start, end);
}

export function utilityOf(token: string): string {
  if (!token.includes(":")) return trimBang(token);
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const c = token.charCodeAt(i);
    if (c === 91 || c === 40) depth++;
    else if (c === 93 || c === 41) depth = depth > 0 ? depth - 1 : 0;
    else if (c === 58 && depth === 0) start = i + 1;
  }
  return trimBang(start === 0 ? token : token.slice(start));
}

function makeInside(covered: [number, number][]): (at: number) => boolean {
  let sorted = false;
  let cursor = 0;
  return (at: number) => {
    if (covered.length === 0) return false;
    if (!sorted) {
      covered.sort((a, b) => a[0] - b[0]);
      sorted = true;
    }
    if (cursor > 0 && (covered[cursor]?.[0] ?? 0) > at) cursor = 0;
    while (cursor < covered.length && (covered[cursor]?.[1] ?? 0) <= at) cursor++;
    const span = covered[cursor];
    return span !== undefined && at >= span[0] && at < span[1];
  };
}

export function classLists(source: string, options: { calls?: readonly string[] } = {}): ClassList[] {
  const custom = options.calls !== undefined;
  if (!custom) {
    const cached = classListCache.get(source);
    if (cached !== undefined) return cached;
  }
  const group = custom
    ? new RegExp(`\\b(?:class|className|class:list)\\s*=\\s*\\{|\\b(?:${options.calls?.join("|")})\\s*\\(`, "g")
    : DEFAULT_GROUP;
  group.lastIndex = 0;
  const lists: ClassList[] = [];
  const covered: [number, number][] = [];
  const inside = makeInside(covered);
  attributeLists(source, covered, lists);
  groupLists(source, covered, inside, group, lists);
  literalLists(source, inside, lists);
  applyLists(source, lists);
  if (!custom) {
    if (classListCache.size >= MAX_CLASSLIST_CACHE) {
      const oldest = classListCache.keys().next();
      if (!oldest.done) classListCache.delete(oldest.value);
    }
    classListCache.set(source, lists);
  }
  return lists;
}
