import { parseFragment } from "parse5";

type Attr = { name: string; value: string };
type Node = {
  nodeName: string;
  tagName?: string;
  attrs?: Attr[];
  childNodes?: Node[];
  value?: string;
};

export type Lists = {
  slots: string[];
  roles: string[];
  headings: string[];
  text: string[];
};

export const LIST_NAMES = ["slots", "roles", "headings", "text"] as const;

const SKIPPED = new Set(["script", "style", "template"]);
const DROPPED_ATTRS = new Set(["class", "style", "id"]);
const CLEARED_ATTRS = new Set(["aria-describedby", "aria-labelledby", "aria-controls"]);
const GENERATED_ID = /(?:^|[\s:_-])(?:astro|svelte|bits|uid|ssr)-[a-z0-9]{4,}(?=$|[\s:_-])|:r[0-9a-z]+:/i;
const HEADING = /^h[1-6]$/;

const STOCK_CLOSED =
  /^(tooltip-(portal|positioner|content|arrow)|dropdown(-menu)?-(portal|content|sub-portal|sub-content)|sidebar-mobile(-content)?|sheet|alert-dialog-(backdrop|content))$/;
const STOCK_WRAPPER =
  /^(tooltip|tooltip-trigger|dropdown|dropdown-trigger|dropdown-menu-trigger|sidebar-provider|navigation-menu-list|checkbox-indicator|sidebar-menu-button|floating-root|alert-dialog|alert-dialog-trigger|input-otp-(group|slot|separator))$/;
const STOCK_CONTROL: Record<string, string> = {
  switch: "switch",
  "switch-wrapper": "switch",
  checkbox: "checkbox",
  "checkbox-wrapper": "checkbox",
};

function attributes(attrs: Attr[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const { name, value } of attrs) {
    if (name.startsWith("data-astro-") || name.startsWith("data-svelte-")) continue;
    if (DROPPED_ATTRS.has(name) || GENERATED_ID.test(value)) continue;
    out.set(name, CLEARED_ATTRS.has(name) ? "" : value);
  }
  return out;
}

function inputRole(attrs: Map<string, string>): string | undefined {
  const type = (attrs.get("type") ?? "text").toLowerCase();
  if (type === "checkbox") return "checkbox";
  if (type === "radio") return "radio";
  if (["button", "submit", "reset", "image"].includes(type)) return "button";
  return type === "hidden" ? undefined : "textbox";
}

function implicitRole(tag: string, attrs: Map<string, string>): string | undefined {
  switch (tag) {
    case "a":
      return attrs.has("href") ? "link" : undefined;
    case "button":
      return "button";
    case "nav":
      return "navigation";
    case "header":
      return "banner";
    case "footer":
      return "contentinfo";
    case "ul":
    case "ol":
      return "list";
    case "li":
      return "listitem";
    case "img":
      return "img";
    case "input":
      return inputRole(attrs);
  }
  return HEADING.test(tag) ? "heading" : undefined;
}

function roleOf(tag: string, attrs: Map<string, string>): string | undefined {
  const explicit = attrs.get("role")?.trim().split(/\s+/)[0];
  return explicit !== undefined && explicit !== "" ? explicit : implicitRole(tag, attrs);
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function visitChildren(parent: Node, hidden: boolean, out: Lists): void {
  let run = "";
  const flush = () => {
    const text = collapse(run);
    if (text) out.text.push(text);
    run = "";
  };
  for (const child of parent.childNodes ?? []) {
    if (child.nodeName === "#text") {
      if (!hidden) run += child.value ?? "";
      continue;
    }
    if (child.nodeName === "#comment") continue;
    flush();
    visitElement(child, hidden, out);
  }
  flush();
}

function stockSlot(name: string | undefined, attrs: Map<string, string>, out: Lists): boolean {
  if (name === undefined) return false;
  if (STOCK_CONTROL[name]) {
    out.slots.push(STOCK_CONTROL[name]);
    out.roles.push(STOCK_CONTROL[name]);
    return true;
  }
  if (STOCK_WRAPPER.test(name)) return false;
  const raw = attrs.get("data-variant");
  const variant = name === "button" && raw === "default" ? "primary" : raw;
  out.slots.push(variant ? `${name}[${variant}]` : name);
  return false;
}

function isSkippedElement(tag: string, attrs: Map<string, string>): boolean {
  if (SKIPPED.has(tag)) return true;
  if (tag === "dialog" && !attrs.has("open")) return true;
  return attrs.has("data-prose-copy");
}

function visitElement(node: Node, hidden: boolean, out: Lists): void {
  const tag = node.tagName ?? node.nodeName;
  const attrs = attributes(node.attrs ?? []);
  if (isSkippedElement(tag, attrs)) return;
  const name = attrs.get("data-slot") ?? attrs.get("data-part");
  if (name !== undefined && STOCK_CLOSED.test(name)) return;
  if (stockSlot(name, attrs, out)) return;
  const inert = hidden || attrs.get("aria-hidden") === "true";
  const role = roleOf(tag, attrs);
  if (role && !inert) out.roles.push(role);
  if (HEADING.test(tag) && !inert) out.headings.push(tag);

  visitChildren(node, inert, out);
}

export function normalize(html: string): Lists {
  const out: Lists = { slots: [], roles: [], headings: [], text: [] };
  visitChildren(parseFragment(html), false, out);
  return out;
}
