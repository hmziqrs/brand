import { relative, sep } from "node:path";
import { parseDocument } from "htmlparser2";
import { lineAt } from "../files.ts";
import type { Finding, HtmlRule } from "../types.ts";
import { attr, clip, find, hasSlot, insideSlot, slotOf, squash, textOf, type Node } from "./dom.ts";

export type Page = {
  file: string;
  source: string;
  root: Node;
  path: string;
  lang: string;
  redirect: boolean;
  document: boolean;
};

const errorPage = /^\/(?:404|500)\/?$/;
const inMain = (node: Node): boolean => {
  for (let n = node.parent; n; n = n.parent) if (n.name === "main") return true;
  return false;
};

export function pathOf(dir: string, file: string): string {
  const rel = relative(dir, file).split(sep).join("/");
  return `/${rel.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "")}`;
}

export function pageOf(dir: string, file: string, source: string): Page {
  const root = parseDocument(source, { withStartIndices: true }) as Node;
  const html = find(root, (n) => n.name === "html");
  const refresh = find(root, (n) => n.name === "meta" && attr(n, "http-equiv")?.toLowerCase() === "refresh");
  return {
    file,
    source,
    root,
    path: pathOf(dir, file),
    lang: (attr(html, "lang") ?? "").toLowerCase(),
    redirect: refresh !== undefined,
    document: find(root, (n) => n.name === "body") !== undefined,
  };
}

export const isErrorPage = (page: Page): boolean => errorPage.test(page.path);

export const siteHeader = (page: Page): Node | undefined => find(page.root, (n) => hasSlot(n, "nav-bar") && !inMain(n));

export const siteFooter = (page: Page): Node | undefined =>
  find(page.root, (n) => hasSlot(n, "site-footer") && !inMain(n));

export function metaOf(page: Page, name: string): string | undefined {
  const meta = find(page.root, (n) => n.name === "meta" && (attr(n, "name") ?? attr(n, "property")) === name);
  return attr(meta, "content");
}

export function canonicalOf(page: Page): URL | undefined {
  const link = find(page.root, (n) => n.name === "link" && attr(n, "rel") === "canonical");
  const href = attr(link, "href");
  return href !== undefined && URL.canParse(href) ? new URL(href) : undefined;
}

const SVG_SLOTS = new Set(["svg"]);

export function titleOf(page: Page): string {
  const title = find(page.root, (n) => n.name === "title" && !insideSlot(n, SVG_SLOTS) && n.parent?.name !== "svg");
  return title === undefined ? "" : squash(textOf(title));
}

export function reportOn(
  page: Page,
  rule: HtmlRule,
  at: { node?: Node; message: string; snippet: string; slot?: string },
): Finding {
  const slot = at.slot ?? slotOf(at.node);
  return {
    rule,
    file: page.file,
    line: lineAt(page.source, at.node?.startIndex ?? 0),
    message: at.message,
    snippet: clip(at.snippet),
    ...(slot !== undefined ? { slot } : {}),
  };
}

const LISTED_PAGES = 3;

export function mergeRepeats(findings: readonly Finding[], pathFor: (file: string) => string): Finding[] {
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const key = [finding.rule, finding.message, finding.snippet, finding.slot ?? ""].join("\0");
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [finding]);
    else group.push(finding);
  }
  return [...groups.values()].flatMap((group) => {
    const [first, ...rest] = group;
    if (first === undefined) return [];
    const files = [...new Set(rest.map((finding) => finding.file))].filter((file) => file !== first.file);
    if (files.length === 0) return [first];
    const listed = files.slice(0, LISTED_PAGES).map(pathFor).join(", ");
    const more = files.length > LISTED_PAGES ? ", ..." : "";
    const count = `${files.length} more page${files.length === 1 ? "" : "s"}`;
    return [{ ...first, snippet: `${first.snippet} (and ${count}: ${listed}${more})` }];
  });
}
