import type {} from "remark-rehype";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";
import type { Root as MdastRoot } from "mdast";
import type { ElementContent, Root, RootContent } from "hast";

const ENTITY_DECODE = /&(?:lt|gt|#123|#125);/g;
const ENTITY_MAP: Readonly<Record<string, string>> = {
  "&lt;": "<",
  "&gt;": ">",
  "&#123;": "{",
  "&#125;": "}",
};

const decode = (value: string) =>
  value.includes("&") ? value.replace(ENTITY_DECODE, (entity) => ENTITY_MAP[entity] ?? entity) : value;

export const fenceMetaRemark: Plugin<[], MdastRoot, MdastRoot> = () => (tree) => {
  visit(tree, "code", (node) => {
    if (node.meta) node.data = { ...node.data, hProperties: { ...node.data?.hProperties, dataMeta: node.meta } };
    if (node.value) node.value = decode(node.value);
  });
};

export const fenceMetaRehype: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "code" || typeof node.properties.dataMeta !== "string") return;
    node.data = { ...node.data, meta: node.properties.dataMeta };
    delete node.properties.dataMeta;
  });
};

const fenceChars: Record<string, string> = {
  "{": "&#123;",
  "}": "&#125;",
  "<": "&lt;",
  ">": "&gt;",
};

const BRACE_OR_ANGLE = /[{}<>]/;

export const escapedCharacter = (entity: string): string => ENTITY_MAP[entity] ?? "";

function escapeText(value: string): ElementContent[] {
  const out: ElementContent[] = [];
  for (const part of value.split(/([{}<>])/)) {
    if (!part) continue;
    out.push(
      Object.hasOwn(fenceChars, part)
        ? { type: "raw", value: fenceChars[part] ?? part }
        : { type: "text", value: part },
    );
  }
  return out;
}

function escapeChildren(node: { children?: Array<ElementContent | RootContent> }) {
  const children = node.children;
  if (!children?.length) return;
  let next: Array<ElementContent | RootContent> | undefined;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (!child) continue;
    if (child.type === "text" && child.value && BRACE_OR_ANGLE.test(child.value)) {
      next ??= children.slice(0, i);
      next.push(...escapeText(child.value));
      continue;
    }
    if (child.type === "element") escapeChildren(child);
    if (next) next.push(child);
  }
  if (next) node.children = next;
}

export const fenceBracesRehype: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "pre") return;
    escapeChildren(node);
  });
};

export const braceEscape: Plugin<[], Root> = () => (tree) => {
  escapeChildren(tree);
};
