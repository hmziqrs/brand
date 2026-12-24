import type { FamilyIcon, Finding, HtmlRule } from "../types.ts";
import { attr, classesOf, closest, find, findAll, hasSlot, insideSlot, squash, textOf, type Node } from "./dom.ts";
import { glassGround } from "./material.ts";
import { reportOn, siteFooter, siteHeader, type Page } from "./page.ts";

const stickyClasses = new Set(["sticky", "fixed"]);
const rowVariants = new Set(["rows", "list", "archive"]);
const articleSlots = new Set(["post-article", "post-header", "legal-document", "prose", "page-intro"]);

export const stickyMessage =
  "the site header scrolls away; set sticky on NavBar (or nav={{ sticky: true }} on SiteLayout)";
export const flatMarkMessage =
  "mark drawn flat, but its family entry has a material; install @hmziqrs/brand-textures and drop any material override";
export const texturedMarkMessage =
  "mark drawn with a material, but its family entry has none; personal projects keep a plain icon, so remove the material";
export const sectionLedeMessage =
  "lede under a section heading; delete it, or move a fact readers need into the section body";
export const grayBandMessage =
  'gray section band; remove band="gray" so the section sits on the page background, or use band="brand" once per page';
export const postRowsMessage = 'post list drawn as text rows; use variant="pictures" or variant="cards" on PostList';
export const emptyLinkMessage = "no accessible name; add text, an aria-label, or alt text on the image inside it";

const isSticky = (header: Node): boolean => (attr(header, "data-sticky") ?? "false") !== "false";

function stickyNav(page: Page): Finding[] {
  const header = siteHeader(page);
  if (header === undefined || isSticky(header)) return [];
  if (closest(header, (n) => classesOf(n).some((name) => stickyClasses.has(name))) !== undefined) return [];
  return [
    reportOn(page, "sticky-nav", {
      node: header,
      message: stickyMessage,
      snippet: `nav-bar ${attr(header, "data-variant") ?? ""}`.trim(),
    }),
  ];
}

const isTextured = (mark: Node): boolean =>
  Boolean(attr(mark, "data-material")) || /url\(/.test(attr(mark, "style") ?? "");
export const symbolOf = (mark: Node): string => squash(textOf(mark)).replace(/\.$/, "");

export function flatMark(page: Page, family: readonly FamilyIcon[] = []): Finding[] {
  const materials = new Map(family.map(({ symbol, material }) => [symbol, material ?? null]));
  return [siteHeader(page), siteFooter(page)]
    .flatMap((chrome) => (chrome === undefined ? [] : findAll(chrome, (n) => hasSlot(n, "mark"))))
    .flatMap((mark) => {
      const material = materials.get(symbolOf(mark));
      if (material === undefined || (material !== null) === isTextured(mark)) return [];
      const link = closest(mark, (n) => n.name === "a");
      const name = link === undefined ? "" : ` ${attr(link, "href") ?? ""}`;
      const message = material === null ? texturedMarkMessage : flatMarkMessage;
      return [reportOn(page, "flat-mark", { node: mark, message, snippet: `${symbolOf(mark)}${name}` })];
    });
}

function sectionLede(page: Page): Finding[] {
  return findAll(page.root, (n) => hasSlot(n, "section-head-lede"))
    .filter((lede) => {
      const head = closest(lede, (n) => hasSlot(n, "section-head"));
      if (head !== undefined && find(head, (n) => n.name === "h1") !== undefined) return false;
      return !insideSlot(lede.parent, articleSlots) && closest(lede, (n) => n.name === "article") === undefined;
    })
    .map((lede) =>
      reportOn(page, "section-lede", { node: lede, message: sectionLedeMessage, snippet: squash(textOf(lede)) }),
    );
}

function grayBand(page: Page): Finding[] {
  return findAll(page.root, (n) => attr(n, "data-band") === "gray").map((band) => {
    const heading = find(band, (n) => /^h[1-6]$/.test(n.name ?? ""));
    const title = heading === undefined ? "" : ` ${squash(textOf(heading))}`;
    return reportOn(page, "gray-band", { node: band, message: grayBandMessage, snippet: `data-band="gray"${title}` });
  });
}

function postRows(page: Page): Finding[] {
  return findAll(page.root, (n) => hasSlot(n, "post-list") && rowVariants.has(attr(n, "data-variant") ?? "")).map(
    (list) =>
      reportOn(page, "post-rows", {
        node: list,
        message: postRowsMessage,
        snippet: `data-variant="${attr(list, "data-variant") ?? ""}"`,
      }),
  );
}

const silentTags = new Set(["script", "style", "template", "noscript"]);
const hidden = (node: Node): boolean =>
  attr(node, "hidden") !== undefined || attr(node, "aria-hidden") === "true" || silentTags.has(node.name ?? "");

function contentName(node: Node): string {
  if (node.type === "text") return node.data ?? "";
  if (node.name !== undefined && hidden(node)) return "";
  const own = attr(node, "aria-label") ?? attr(node, "alt") ?? "";
  return own.trim() !== "" ? own : (node.children ?? []).map(contentName).join(" ");
}

const interactive = (node: Node): boolean => {
  const role = attr(node, "role");
  if (node.name === "a") return attr(node, "href") !== undefined;
  return node.name === "button" || role === "button" || role === "link";
};

function labelled(node: Node, root: Node): boolean {
  const ids = (attr(node, "aria-labelledby") ?? "").split(/\s+/).filter((id) => id !== "");
  const byId = ids.some((id) => {
    const target = find(root, (n) => attr(n, "id") === id);
    return target !== undefined && squash(textOf(target)) !== "";
  });
  if (byId) return true;
  if (closest(node.parent, (n) => n.name === "label" && squash(contentName(n)) !== "") !== undefined) return true;
  // why: Starwind prints a control's id as data-id, and only its script sets the real id in the browser.
  const id = attr(node, "id") ?? attr(node, "data-id");
  if (id === undefined) return false;
  const label = find(root, (n) => n.name === "label" && attr(n, "for") === id);
  return label !== undefined && squash(contentName(label)) !== "";
}

const shownAttributes = ["href", "type", "id", "data-slot"] as const;

function openingTag(node: Node): string {
  const parts = shownAttributes.flatMap((name) => {
    const value = attr(node, name);
    return value === undefined || value === "" ? [] : [`${name}="${value}"`];
  });
  return `<${[node.name ?? "", ...parts].join(" ")}>`;
}

const anchorSign = /^[#¶§]+$/u;

function unnamed(node: Node): boolean {
  const name = squash(contentName(node));
  return name === "" || ((attr(node, "href") ?? "").startsWith("#") && anchorSign.test(name));
}

function emptyLink(page: Page): Finding[] {
  return findAll(page.root, interactive)
    .filter((node) => closest(node, hidden) === undefined)
    .filter((node) => unnamed(node) && !attr(node, "title")?.trim() && !labelled(node, page.root))
    .map((node) => reportOn(page, "empty-link", { node, message: emptyLinkMessage, snippet: openingTag(node) }));
}

export const lookRules: Partial<Record<HtmlRule, (page: Page) => Finding[]>> = {
  "sticky-nav": stickyNav,
  "section-lede": sectionLede,
  "gray-band": grayBand,
  "post-rows": postRows,
  "empty-link": emptyLink,
  "glass-ground": glassGround,
};

export const repeatingRules: ReadonlySet<HtmlRule> = new Set<HtmlRule>([
  "sticky-nav",
  "flat-mark",
  "glass-ground",
  "empty-link",
  "site-chrome",
  "unique-title",
  "shared-og",
  "missing-asset",
  "empty-search",
  "link-slash",
]);
