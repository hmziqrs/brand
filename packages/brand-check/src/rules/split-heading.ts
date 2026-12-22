import { blankComments } from "../classes.ts";
import { lineAt } from "../files.ts";
import type { Finding } from "../types.ts";
import { readTagEnd } from "./controls.ts";

export const splitHeadingMessage =
  "heading on the left with its text on the right; stack them, with the heading above its content";

type Tag = { name: string; attrs: string; at: number; end: number; children: Tag[]; parent: Tag | null };

const voidTags = new Set(["br", "hr", "img", "input", "link", "meta", "source", "track", "wbr", "col"]);
const headingTags = new Set(["h1", "h2", "h3"]);
const headingParts = new Set(["SectionHead", "AccentTitle"]);
const cardParts = [
  "Card",
  "CardHeader",
  "CardTitle",
  "CardDescription",
  "CardContent",
  "CardFooter",
  "OutlineCard",
  "PersonCard",
  "PostCard",
  "StatTile",
];
const textParts = new Set([
  "p",
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  ...cardParts,
  "Prose",
  "RichText",
  "Bullets",
  "ListRow",
  "Questions",
  "Question",
  "Accordion",
  "AccordionItem",
  "AccordionTrigger",
  "AccordionContent",
  "PostList",
]);
const plainParts = new Set([
  "div",
  "span",
  "a",
  "strong",
  "em",
  "b",
  "i",
  "small",
  "code",
  "br",
  "time",
  "section",
  "Fragment",
  "Button",
  "Tag",
  "InlineCode",
  "svg",
  "path",
]);
const exemptParents = new Set([
  "nav",
  "aside",
  "header",
  "footer",
  "li",
  "dialog",
  "form",
  "figure",
  "article",
  "ProductWindow",
  "AppMock",
  "Rail",
]);
const exemptName = /Card|Hero|Footer|Dialog|Menu|Sheet|Popover/;
const columnsClass = /(?:^|[\s"'`:])grid-cols-(\[[^\]\s]+\]|\d+)(?=[\s"'`]|$)/g;

function parseTags(source: string): Tag {
  const root: Tag = { name: "", attrs: "", at: 0, end: source.length, children: [], parent: null };
  let open = root;
  let from = 0;
  for (const match of source.matchAll(/<(\/?)([A-Za-z][\w.:-]*)/g)) {
    if (match.index < from) continue;
    const name = match[2] ?? "";
    if (match[1] === "/") {
      let target: Tag | null = open;
      while (target !== null && target.name !== name) target = target.parent;
      if (target === null || target.parent === null) continue;
      target.end = match.index;
      open = target.parent;
      continue;
    }
    const start = match.index + match[0].length;
    from = readTagEnd(source, start);
    const attrs = source.slice(start, from - 1);
    const tag: Tag = { name, attrs, at: match.index, end: from, children: [], parent: open };
    open.children.push(tag);
    if (!attrs.trimEnd().endsWith("/") && !voidTags.has(name)) open = tag;
  }
  return root;
}

const withInner = (tag: Tag): Tag[] => [tag, ...tag.children.flatMap(withInner)];
const isHeading = (tag: Tag): boolean => headingTags.has(tag.name) || headingParts.has(tag.name);

function tracks(value: string): number {
  if (!value.startsWith("[")) return Number(value);
  return value.replace(/\([^)]*\)/g, "").split("_").length;
}

function hasTwoColumns(tag: Tag): boolean {
  if (!/(?:^|[\s"'`:])grid(?=[\s"'`]|$)/.test(tag.attrs)) return false;
  const counts = [...tag.attrs.matchAll(columnsClass)].map((match) => tracks(match[1] ?? ""));
  return Math.max(0, ...counts) === 2 || counts.includes(12);
}

function isExempt(tag: Tag): boolean {
  for (let n: Tag | null = tag; n !== null; n = n.parent)
    if (exemptParents.has(n.name) || exemptName.test(n.name)) return true;
  return false;
}

function isSplit(tag: Tag, source: string): boolean {
  const [first, second, ...rest] = tag.children;
  if (first === undefined || second === undefined || rest.length > 0) return false;
  if (!hasTwoColumns(tag) || isExempt(tag)) return false;
  const left = withInner(first);
  const heading = left.find(isHeading);
  if (heading === undefined || left.some((part) => !isHeading(part) && !isText(part))) return false;
  const right = withInner(second);
  if (right[0]?.name === heading.name || second.children[0]?.name === heading.name) return false;
  if (/\{@render|<slot\b/.test(source.slice(second.at, second.end))) return false;
  return right.every(isText) && right.some((part) => textParts.has(part.name));
}

const isText = (tag: Tag): boolean => textParts.has(tag.name) || plainParts.has(tag.name);

function blankCode(file: string, source: string): string {
  const blank = (text: string): string => text.replace(/[^\n]/g, " ");
  const bare = file.endsWith(".astro") ? source.replace(/^\s*---\n[\s\S]*?\n---/, blank) : source;
  return bare.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, blank);
}

export function splitHeading(file: string, source: string): Finding[] {
  if (!/\.(?:svelte|astro)$/.test(file)) return [];
  const clean = blankCode(file, blankComments(file, source));
  return withInner(parseTags(clean))
    .filter((tag) => isSplit(tag, clean))
    .map((tag) => ({
      rule: "split-heading",
      file,
      line: lineAt(source, tag.at),
      message: splitHeadingMessage,
      snippet: source.slice(tag.at, tag.end).split("\n")[0]?.trim().slice(0, 140) ?? "",
    }));
}
