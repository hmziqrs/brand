import type { Plugin } from "unified";
import { visit } from "unist-util-visit";
import type { Element, Root } from "hast";
import { slug } from "../scroll-spy.ts";
import { el, textOf } from "./hast.ts";

export type HeadingAnchorOptions = {
  locale?: string;
  label?: string;
  headingLabel?: string;
};

export function assignHeadingIds(texts: readonly string[], locale?: string): string[] {
  const seen = new Map<string, number>();
  const used = new Set<string>();
  const numbered = (base: string, nth: number) => (nth > 0 ? `${base}-${nth}` : base);
  return texts.map((value) => {
    const base = slug(value, locale);
    if (!base) return "";
    let nth = seen.get(base) ?? 0;
    while (used.has(numbered(base, nth))) nth++;
    seen.set(base, nth + 1);
    used.add(numbered(base, nth));
    return numbered(base, nth);
  });
}

function anchorLink(id: string, label: string): Element {
  return el("a", { class: "heading-anchor", href: `#${id}`, ariaLabel: label });
}

export const headingAnchor: Plugin<[HeadingAnchorOptions?], Root> = function (options) {
  const label = [options?.label, options?.headingLabel].find((value) => value !== undefined && value !== "");
  return (tree) => {
    const headings: Element[] = [];
    visit(tree, "element", (node) => {
      if (node.tagName === "h2" || node.tagName === "h3" || node.tagName === "h4") headings.push(node);
    });
    const titles = headings.map((node) => textOf(node).trim());
    const ids = assignHeadingIds(titles, options?.locale);
    headings.forEach((node, index) => {
      const id = ids[index] ?? "";
      if (!id) return;
      node.properties.id ??= id;
      const existing = typeof node.properties.id === "string" && node.properties.id ? node.properties.id : id;
      node.children.push(anchorLink(existing, label ?? titles[index] ?? id));
    });
  };
};
