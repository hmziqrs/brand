import type { Content, Element, ElementContent, Nodes, Properties, Text } from "hast"

/* Class strings match the kit components' markup. Tailwind only scans what it is told to: a stylesheet rendering
 * Markdown output needs an `@source` for this folder. */

export function el(tagName: string, properties: Properties, ...children: ElementContent[]): Element {
  return { type: "element", tagName, properties, children }
}

export function text(value: string): Text {
  return { type: "text", value }
}

export function textOf(node: Nodes | Content): string {
  if (node.type === "text") return node.value
  if ("children" in node) return node.children.map(textOf).join("")
  return ""
}
