import type { Plugin } from "unified";
import { visit } from "unist-util-visit";
import type { Element, Root } from "hast";
import { barClass, blockClass, fenceMetaOf, parseFenceMeta } from "./code-meta.ts";
import { el, text, textOf } from "./hast.ts";
import { canonicalLang } from "./langs.ts";

export type OutlineNode = { label: string; children: OutlineNode[] };

export function parseOutline(source: string): OutlineNode[] {
  const roots: OutlineNode[] = [];
  const open: { indent: number; node: OutlineNode }[] = [];
  for (const line of source.replaceAll("\t", "    ").split("\n")) {
    const label = line.trim();
    if (!label) continue;
    const indent = line.search(/\S/);
    while ((open.at(-1)?.indent ?? -1) >= indent) open.pop();
    const node: OutlineNode = { label, children: [] };
    (open.at(-1)?.node.children ?? roots).push(node);
    open.push({ indent, node });
  }
  return roots;
}

export function splitNote(label: string): { name: string; note?: string } {
  const match = /^((?:`[^`]*`|[^`])*?)\s+#\s+(.*)$/.exec(label);
  const name = (match?.[1] ?? label).trim();
  const note = match?.[2]?.trim();
  return note ? { name, note } : { name };
}

function languageOf(code: Element): string {
  const names = Array.isArray(code.properties.className) ? code.properties.className : [];
  const language = names.find((name) => typeof name === "string" && name.startsWith("language-"));
  return canonicalLang(String(language ?? "").replace("language-", ""));
}

export type FenceRenderer = (source: string, lang: string) => Element | undefined;

function drawnFence(pre: Element, slot: string, draw: FenceRenderer): Element | undefined {
  const code = pre.children[0];
  if (code?.type !== "element" || code.tagName !== "code") return undefined;
  const drawing = draw(textOf(code), languageOf(code));
  if (!drawing) return undefined;
  const { title } = parseFenceMeta(fenceMetaOf(code));
  const label = el("span", { class: "text-xs text-muted-foreground" }, text(title ?? ""));
  return el(
    "div",
    { dataSlot: slot, dir: "ltr", class: blockClass },
    ...(title ? [el("div", { class: barClass }, label)] : []),
    drawing,
  );
}

export function drawFences(slot: string, draw: FenceRenderer): ReturnType<Plugin<[], Root>> {
  return (tree) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "pre" || index === undefined || !parent) return;
      const replacement = drawnFence(node, slot, draw);
      if (replacement) parent.children[index] = replacement;
    });
  };
}
