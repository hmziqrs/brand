import type { Plugin } from "unified";
import { visit } from "unist-util-visit";
import type { Root } from "hast";
import { slug } from "../scroll-spy.ts";
import { textOf } from "./hast.ts";

export const headingAnchor: Plugin<[], Root> = () => (tree) => {
  const seen = new Map<string, number>();
  visit(tree, "element", (node) => {
    if (node.tagName !== "h2" && node.tagName !== "h3") return;
    if (node.properties.id) return;
    const base = slug(textOf(node));
    if (!base) return;
    const nth = seen.get(base) ?? 0;
    seen.set(base, nth + 1);
    node.properties.id = nth > 0 ? `${base}-${nth}` : base;
  });
};
