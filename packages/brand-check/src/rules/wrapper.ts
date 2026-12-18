import { blankComments } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";

export const wrapperMessage = (inner: string): string =>
  "Compose <" + inner + "> directly; add a recipe to families.json instead of a wrapper component";

type Tag = { name: string; start: number; end: number; closing: boolean; selfClosing: boolean; attrs: string };
type Root = { name: string; start: number; attrs: string; body: string };
type Attribute = { name: string; value: string | undefined; next: number };

const literalValue = /^(?:"[^"]*"|'[^']*'|\{\s*(?:"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?|true|false|null)\s*\})$/;
const passthroughValue = /^\{[A-Za-z_$][\w$]*\}$/;
const directive = /^(?:on:|bind:|class:|use:|transition:|in:|out:|animate:)/;
const vendored = /(?:^|\/)(?:ui|starwind)\//;

function braceEnd(text: string, from: number): number {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return i + 1;
  }
  return -1;
}

function valueEnd(attrs: string, from: number): number {
  const q = attrs[from] ?? "";
  if (q === '"' || q === "'") return attrs.indexOf(q, from + 1) + 1;
  if (q === "{") return braceEnd(attrs, from);
  return from + (/^\S+/.exec(attrs.slice(from))?.[0].length ?? 0);
}

function readTag(text: string, start: number): Tag | undefined {
  let i = start + 1;
  const closing = text[i] === "/";
  if (closing) i++;
  const name = /^[A-Za-z][\w.:-]*/.exec(text.slice(i, i + 200))?.[0];
  if (name === undefined) return undefined;
  i += name.length;
  const attrStart = i;
  let depth = 0;
  let quote = "";
  for (; i < text.length; i++) {
    const c = text[i] ?? "";
    if (quote !== "") {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ">" && depth === 0) {
      const raw = text.slice(attrStart, i);
      return { name, start, end: i + 1, closing, selfClosing: /\/\s*$/.test(raw), attrs: raw.replace(/\/\s*$/, "") };
    }
  }
  return undefined;
}

function closingEnd(markup: string, open: Tag): { at: number; end: number } | undefined {
  let depth = 1;
  let i = open.end;
  while (i < markup.length) {
    const lt = markup.indexOf("<", i);
    const tag = lt < 0 ? undefined : readTag(markup, lt);
    if (lt < 0) return undefined;
    if (tag === undefined) {
      i = lt + 1;
      continue;
    }
    if (tag.name === open.name) {
      if (tag.closing) depth--;
      else if (!tag.selfClosing) depth++;
      if (depth === 0) return { at: lt, end: tag.end };
    }
    i = tag.end;
  }
  return undefined;
}

function singleRoot(markup: string): Root | undefined {
  const first = markup.search(/\S/);
  if (first < 0 || markup[first] !== "<") return undefined;
  const open = readTag(markup, first);
  if (open === undefined || open.closing || !/^[A-Z]/.test(open.name)) return undefined;
  const close = open.selfClosing ? { at: open.end, end: open.end } : closingEnd(markup, open);
  if (close === undefined || markup.slice(close.end).trim() !== "") return undefined;
  const body = open.selfClosing ? "" : markup.slice(open.end, close.at);
  return { name: open.name, start: first, attrs: open.attrs, body };
}

function readAttribute(attrs: string, at: number): Attribute | undefined {
  const name = /^[^\s=>/{}"']+/.exec(attrs.slice(at))?.[0];
  if (name === undefined) return undefined;
  if (attrs[at + name.length] !== "=") return { name, value: undefined, next: at + name.length };
  const from = at + name.length + 1;
  const end = valueEnd(attrs, from);
  if (end <= from) return undefined;
  return { name, value: attrs.slice(from, end), next: end };
}

function attributeFixed(attribute: Attribute): boolean {
  const { name, value } = attribute;
  if (directive.test(name)) return false;
  if (value === undefined) return !name.includes(":");
  return literalValue.test(value) || value === "{" + name + "}" || (name === "class" && value === "{className}");
}

function fixedAttributes(attrs: string): boolean {
  let i = 0;
  while (i < attrs.length) {
    while (i < attrs.length && /\s/.test(attrs[i] ?? "")) i++;
    if (i >= attrs.length) break;
    if (attrs[i] === "{") {
      const end = braceEnd(attrs, i);
      const shorthand = attrs.slice(i, end).slice(1, -1).trim();
      if (end < 0 || !(attrs.startsWith("{...", i) || (passthroughValue.test(attrs.slice(i, end)) && shorthand !== "")))
        return false;
      i = end;
      continue;
    }
    const attribute = readAttribute(attrs, i);
    if (attribute === undefined || !attributeFixed(attribute)) return false;
    i = attribute.next;
  }
  return true;
}

function childrenPassthrough(body: string): boolean {
  if ((body.match(/\{#if\b/g) ?? []).length > 1) return false;
  const rest = body
    .replace(/\{#if\b[^}]*\}|\{\/if\}/g, " ")
    .replace(/\{@render\b[^}]*\}/g, " ")
    .replace(/<slot\b[^>]*\/>|<slot\b[^>]*>\s*<\/slot>/g, " ");
  return rest.trim() === "";
}

function importsBinding(source: string, name: string): boolean {
  const bound = new RegExp(
    "\\bimport\\s+(?!type\\s+)(?:[\\w$]+\\s*,\\s*)?(?:\\{[^}]*\\b" +
      name +
      "\\b[^}]*\\}|\\*\\s+as\\s+" +
      name +
      "\\b|" +
      name +
      "\\b)\\s*from",
  );
  return bound.test(source);
}

function markupOf(file: string, source: string): string {
  const text = blankComments(file, source);
  const blank = (match: string) => match.replace(/[^\n]/g, " ");
  if (file.endsWith(".astro")) return text.replace(/^\s*---[\s\S]*?\n---/, blank);
  return text.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, blank);
}

export function wrapper(file: string, source: string): Finding[] {
  if (!/\.(?:svelte|astro)$/.test(file) || vendored.test(file)) return [];
  const clean = blankComments(file, source);
  const root = singleRoot(markupOf(file, source));
  if (root === undefined || !importsBinding(clean, root.name.split(".")[0] ?? root.name)) return [];
  if (!fixedAttributes(root.attrs) || !childrenPassthrough(root.body)) return [];
  const snippet = source.slice(root.start).split("\n")[0] ?? "";
  return [{ rule: "wrapper", file, line: lineAt(source, root.start), message: wrapperMessage(root.name), snippet }];
}
