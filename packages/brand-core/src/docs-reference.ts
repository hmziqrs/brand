import { slug } from "./scroll-spy.ts";

export type DocsItem = { html?: string; sub?: DocsItem[]; blocks?: DocsBlock[] };

export type DocsCodeFile = { label: string; lang: string; code: string };

export type DocsTone = "note" | "tip" | "caution" | "danger";

export type DocsBlock =
  | { kind: "p"; html: string }
  | { kind: "h2" | "h3" | "h4"; id: string; text: string }
  | { kind: "code"; files: DocsCodeFile[] }
  | { kind: "list"; ordered: boolean; items: DocsItem[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "aside"; tone: DocsTone; title: string; blocks: DocsBlock[]; mine?: boolean }
  | { kind: "install"; commands: [manager: string, command: string][]; items: string[] }
  | { kind: "quote"; html: string }
  | { kind: "hr" };

export type DocsMenuLink = { title: string; key?: string; href?: string };

export type DocsMenuGroup = { group: string | null; pages: DocsMenuLink[] };

export type DocsPageData = {
  key: string;
  title: string;
  group: string | null;
  desc?: string;
  updated?: string;
  edit?: string;
  applies?: string;
  reviewed?: string;
  blocks: DocsBlock[];
};

export type DocsSiteData = {
  product: string;
  base: string;
  github: string;
  start: string;
  menu: DocsMenuGroup[];
  pages: Record<string, DocsPageData>;
  order: string[];
};

export type DocsHeading = { id: string; label: string; level: 2 | 3 };

export function docsHeadings(page: DocsPageData, prefix: string): DocsHeading[] {
  return page.blocks.flatMap((b) =>
    b.kind === "h2" || b.kind === "h3"
      ? [{ id: `${prefix}-${b.id}`, label: b.text, level: b.kind === "h2" ? (2 as const) : (3 as const) }]
      : [],
  );
}

export function docsNeighbours(site: DocsSiteData, key: string) {
  const i = site.order.indexOf(key);
  const prevKey = i > 0 ? site.order[i - 1] : undefined;
  const nextKey = i >= 0 && i < site.order.length - 1 ? site.order[i + 1] : undefined;
  return {
    prev: prevKey !== undefined ? site.pages[prevKey] : undefined,
    next: nextKey !== undefined ? site.pages[nextKey] : undefined,
  };
}

export function docsLinker(site: DocsSiteData, here: string, prefix: string) {
  const go = (key: string, anchor?: string) => `${here}#~${key}${anchor ? `~${prefix}-${anchor}` : ""}`;
  const resolve = (href: string): { href: string; external: boolean } => {
    if (href.startsWith("#")) return { href: `#${prefix}-${href.slice(1)}`, external: false };
    const m = href.match(/^\/docs\/?([^#]*?)\/?(?:#(.*))?$/);
    if (m) {
      const rawKey = m[1] ?? "";
      const key = rawKey || "index";
      if (site.pages[key]) return { href: go(key, m[2]), external: false };
    }
    if (href.startsWith("/")) return { href: site.base + href, external: true };
    return { href, external: /^https?:/.test(href) };
  };
  const html = (s: string) =>
    s.replace(/<a href="([^"]*)">/g, (_, h: string) => {
      const r = resolve(h.replace(/&amp;/g, "&"));
      return r.external ? `<a href="${r.href}" target="_blank" rel="noreferrer">` : `<a href="${r.href}">`;
    });
  return { go, resolve, html };
}

export function docsJump(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start",
  });
}

const plainClick = (event: MouseEvent) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

function panelHref(href: string, here: string): string | undefined {
  if (!href.startsWith(`${here}#~`)) return undefined;
  return href.slice(here.length + 2);
}

function sectionHref(href: string): string | undefined {
  if (!href.startsWith("#") || href.startsWith("#/")) return undefined;
  return decodeURIComponent(href.slice(1));
}

export function docsFollow(event: MouseEvent, here: string, open: (key: string, anchor?: string) => void) {
  if (!plainClick(event)) return;
  const a = (event.target as Element | null)?.closest?.("a");
  const href = a?.getAttribute("href");
  if (!a || !href || a.target === "_blank") return;
  const panel = panelHref(href, here);
  if (panel !== undefined) {
    event.preventDefault();
    const [key = "", anchor] = panel.split("~");
    open(key, anchor);
    return;
  }
  const section = sectionHref(href);
  if (section !== undefined) {
    event.preventDefault();
    docsJump(section);
  }
}

const docTones: Record<string, DocsTone> = {
  NOTE: "note",
  IMPORTANT: "note",
  TIP: "tip",
  WARNING: "caution",
  CAUTION: "danger",
};
const docLanguages = new Set(["bash", "css", "json", "python", "rust", "svelte", "toml", "typescript", "text"]);
const docAliases: Record<string, string> = {
  ts: "typescript",
  sh: "bash",
  shell: "bash",
  py: "python",
  rs: "rust",
  txt: "text",
};
const bulletLine = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function docsInline(text: string): string {
  const codes: string[] = [];
  let out = escapeHtml(text).replace(
    /`([^`]+)`/g,
    (_, code: string) => `\uE000${codes.push(`<code>${code}</code>`) - 1}\uE000`,
  );
  out = out
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return out.replace(/\uE000(\d+)\uE000/g, (_, index: string) => codes[Number(index)] ?? "");
}

function docCells(row: string) {
  return row
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

function docListItem(lines: string[]): DocsBlock {
  const ordered = /^\s*\d+\./.test(lines[0] ?? "");
  const items: DocsItem[] = [];
  for (const line of lines) {
    const match = bulletLine.exec(line);
    if (!match) continue;
    const indent = match[1] ?? "";
    const body = match[3] ?? "";
    const last = items[items.length - 1];
    if (indent.length >= 2 && last) (last.sub ??= []).push({ html: docsInline(body) });
    else items.push({ html: docsInline(body) });
  }
  return { kind: "list", ordered, items };
}

type DocState = { lines: string[]; index: number; blocks: DocsBlock[] };

const lineAt = (state: DocState, offset = 0): string => state.lines[state.index + offset] ?? "";

function readFence(state: DocState): boolean {
  const fence = /^```(\S*)\s*(.*)$/.exec(lineAt(state));
  if (!fence) return false;
  const body: string[] = [];
  for (state.index++; state.index < state.lines.length && !lineAt(state).startsWith("```"); state.index++)
    body.push(lineAt(state));
  state.index++;
  const rawLang = fence[1] ?? "";
  const lang = docAliases[rawLang] ?? rawLang;
  const title = /title="([^"]*)"/.exec(fence[2] ?? "")?.[1];
  const known = docLanguages.has(lang) ? lang : "text";
  state.blocks.push({ kind: "code", files: [{ label: title ?? "", lang: known, code: body.join("\n") }] });
  return true;
}

function readHeading(state: DocState): boolean {
  const heading = /^(#{2,4})\s+(.+?)\s*$/.exec(lineAt(state));
  if (!heading?.[1] || heading[2] === undefined) return false;
  const text = heading[2].replace(/`([^`]*)`/g, "$1");
  state.blocks.push({ kind: `h${heading[1].length}` as "h2" | "h3" | "h4", id: slug(text), text });
  state.index++;
  return true;
}

function readRule(state: DocState): boolean {
  if (!/^---+\s*$/.test(lineAt(state))) return false;
  state.blocks.push({ kind: "hr" });
  state.index++;
  return true;
}

function readQuote(state: DocState): boolean {
  const { lines } = state;
  if (!lineAt(state).startsWith(">")) return false;
  const quote: string[] = [];
  for (; state.index < lines.length && lineAt(state).startsWith(">"); state.index++)
    quote.push(lineAt(state).replace(/^>\s?/, ""));
  const head = /^\[!(\w+)\]\s*(.*)$/.exec(quote[0] ?? "");
  const type = head?.[1]?.toUpperCase();
  const tone = type ? docTones[type] : undefined;
  if (!head || !type || !tone) {
    state.blocks.push({ kind: "quote", html: docsInline(quote.join(" ")) });
    return true;
  }
  const customTitle = head[2] ?? "";
  const title = customTitle || type.slice(0, 1) + type.slice(1).toLowerCase();
  state.blocks.push({ kind: "aside", tone, title, blocks: docsBlocks(quote.slice(1).join("\n")) });
  return true;
}

function readTable(state: DocState): boolean {
  const { lines } = state;
  const line = lineAt(state);
  if (!line.includes("|") || !/^\s*\|?\s*:?-{3,}/.test(lineAt(state, 1))) return false;
  const head = docCells(line).map(docsInline);
  const rows: string[][] = [];
  for (state.index += 2; state.index < lines.length && lineAt(state).includes("|"); state.index++)
    rows.push(docCells(lineAt(state)).map(docsInline));
  state.blocks.push({ kind: "table", head, rows });
  return true;
}

function readList(state: DocState): boolean {
  const { lines } = state;
  if (!bulletLine.test(lineAt(state))) return false;
  const group: string[] = [];
  for (
    ;
    state.index < lines.length && (bulletLine.test(lineAt(state)) || (group.length && /^\s+\S/.test(lineAt(state))));
    state.index++
  )
    group.push(lineAt(state));
  state.blocks.push(docListItem(group));
  return true;
}

function readParagraph(state: DocState): void {
  const { lines } = state;
  const para: string[] = [];
  for (
    ;
    state.index < lines.length &&
    lineAt(state).trim() &&
    !/^(```|#{2,4}\s|>|---+\s*$)/.test(lineAt(state)) &&
    !bulletLine.test(lineAt(state));
    state.index++
  )
    para.push(lineAt(state).trim());
  state.blocks.push({ kind: "p", html: docsInline(para.join(" ")) });
}

const docReaders = [readFence, readHeading, readRule, readQuote, readTable, readList];

export function docsBlocks(markdown: string): DocsBlock[] {
  const state: DocState = { lines: markdown.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n"), index: 0, blocks: [] };
  while (state.index < state.lines.length) {
    if (!lineAt(state).trim()) {
      state.index++;
      continue;
    }
    if (!docReaders.some((read) => read(state))) readParagraph(state);
  }
  return state.blocks;
}
