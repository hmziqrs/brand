import type { Plugin } from "unified"
import { visit } from "unist-util-visit"
import type { Root } from "hast"
import { slug } from "../scroll-spy.ts"
import { textOf } from "./hast.ts"

/*
 * Anchored `##` and `###` headings: the id is the heading's text through the kit's `slug`, so
 * TOC links and scroll spy match it. Repeats get `slug-1`, `slug-2` (github-slugger style).
 * `#` and `####` are left alone: a page's title is its own block.
 */

/** Gives every h2 and h3 an id made from its text. A rehype plugin. */
export const headingAnchor: Plugin<[], Root> = () => (tree) => {
  // Per document: two posts that each have one `## Setup` start fresh.
  const seen = new Map<string, number>()
  visit(tree, "element", (node) => {
    if (node.tagName !== "h2" && node.tagName !== "h3") return
    if (node.properties.id) return
    const base = slug(textOf(node))
    if (!base) return
    const nth = seen.get(base) ?? 0
    seen.set(base, nth + 1)
    node.properties.id = nth > 0 ? `${base}-${nth}` : base
  })
}
