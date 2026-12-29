import { lineAt } from "../files.ts";
import { find, insideSlot, slotOf, textOf, type Node } from "./dom.ts";
import { isLabel, message as labelMessage, snippetOf } from "./labels.ts";
import type { Page } from "./page.ts";
import type { Finding, HtmlRule } from "../types.ts";

const skippedTags = new Set([
  "header",
  "nav",
  "aside",
  "script",
  "style",
  "template",
  "noscript",
  "title",
  "desc",
  "svg",
]);

function hiddenFromReaders(node: Node) {
  const a = node.attribs ?? {};
  if ("hidden" in a) return true;
  if (a["aria-hidden"] === "true") return true;
  const classes = (a.class ?? "").split(/\s+/);
  if (classes.includes("sr-only") || classes.includes("hidden")) return true;
  if (/display\s*:\s*none/i.test(a.style ?? "")) return true;
  return false;
}

type Group = { at: number; texts: string[]; slot?: string };

function addGroupText(node: Node, child: Node, groups: Map<Node | string, Group>) {
  const text = (child.data ?? "").replace(/\s+/g, " ").trim();
  if (!text) return;
  const slot = slotOf(node);
  const key = slot ?? node;
  const group = groups.get(key) ?? { at: child.startIndex ?? 0, texts: [], slot };
  group.texts.push(text);
  groups.set(key, group);
}

function descendInto(child: Node, inMain: boolean): boolean {
  if (child.type !== "tag") return true;
  if (child.name === "header" && inMain) return false;
  if (skippedTags.has(child.name ?? "")) return true;
  return hiddenFromReaders(child);
}

function markH1Ancestors(root: Node, target: Node): Set<Node> {
  const ancestors = new Set<Node>();
  for (let node: Node | null | undefined = target; node; node = node.parent) {
    ancestors.add(node);
    if (node === root) break;
  }
  return ancestors;
}

function aboveH1(file: string, source: string, root: Node): Finding[] {
  if (!source.includes("<h1") && !source.includes("<H1")) return [];
  const mainNode = find(root, (n) => n.name === "main");
  const scope = mainNode ?? find(root, (n) => n.name === "body") ?? root;
  const h1 = find(scope, (n) => n.name === "h1");
  if (!h1) return [];
  const h1Path = markH1Ancestors(scope, h1);
  const inMain = mainNode !== undefined;
  const groups: Map<Node | string, Group> = new Map();
  let done = false;
  const visit = (node: Node) => {
    for (const child of node.children ?? []) {
      if (done) return;
      if (child.type === "text") {
        addGroupText(node, child, groups);
        continue;
      }
      if (child.type !== "tag" && child.type !== "script" && child.type !== "style") continue;
      if (child === h1 || child.name === "h1") {
        done = true;
        return;
      }
      if (descendInto(child, inMain)) {
        if (h1Path.has(child)) visit(child);
        continue;
      }
      visit(child);
    }
  };
  visit(scope);
  return [...groups.values()].map(({ at, texts, slot }) => {
    const text = texts.join(" ");
    return {
      rule: "above-h1" as const,
      file,
      line: lineAt(source, at),
      message: "text above the page's h1; a page opens with its h1",
      snippet: text.length > 140 ? `${text.slice(0, 137)}...` : text,
      ...(slot ? { slot } : {}),
    };
  });
}

function labelsHtml(file: string, source: string, root: Node): Finding[] {
  if (!source.includes("uppercase")) return [];
  const found: Finding[] = [];
  const visit = (node: Node) => {
    for (const child of node.children ?? []) {
      if (child.type !== "tag") continue;
      const classes = child.attribs?.class;
      if (classes && isLabel(classes)) {
        const slot = slotOf(child);
        found.push({
          rule: "labels",
          file,
          line: lineAt(source, child.startIndex ?? 0),
          message: labelMessage,
          snippet: snippetOf(classes),
          ...(slot ? { slot } : {}),
        });
      }
      visit(child);
    }
  };
  visit(root);
  return found;
}

function footerForm(file: string, source: string, root: Node): Finding[] {
  if (!source.includes("<form") && !source.includes("<FORM")) return [];
  const found: Finding[] = [];
  const visit = (node: Node, inFooter: boolean) => {
    for (const child of node.children ?? []) {
      if (child.type !== "tag") continue;
      const footer = inFooter || child.name === "footer" || child.attribs?.["data-slot"] === "site-footer";
      if (footer && child.name === "form") {
        found.push({
          rule: "footer-form",
          file,
          line: lineAt(source, child.startIndex ?? 0),
          message: "form inside site footer; use a dedicated newsletter band or page instead",
          snippet: "<form>",
          slot: slotOf(child) ?? "site-footer",
        });
        continue;
      }
      visit(child, footer);
    }
  };
  visit(root, false);
  return found;
}

const utilityPageSlots = new Set(["site-page", "legal-document"]);
const docsTitleSlots = new Set(["docs-title"]);

function duplicateLedeSlot(node: Node): string | null {
  const slot = node.attribs?.["data-slot"];
  if (slot === "page-intro-lede" && insideSlot(node.parent, utilityPageSlots)) return "page-intro-lede";
  if (slot === "docs-title-lede") return "docs-title-lede";
  if (node.name === "p" && insideSlot(node.parent, docsTitleSlots)) return "docs-title";
  return null;
}

function duplicateLede(file: string, source: string, root: Node): Finding[] {
  if (!source.includes("description") && !source.includes("DESCRIPTION")) return [];
  const meta = find(root, (n) => n.name === "meta" && (n.attribs?.name ?? "").toLowerCase() === "description");
  const description = (meta?.attribs?.content ?? "").replace(/\s+/g, " ").trim();
  if (!description) return [];
  const found: Finding[] = [];
  const visit = (node: Node) => {
    for (const child of node.children ?? []) {
      if (child.type !== "tag") continue;
      const slot = duplicateLedeSlot(child);
      if (slot) {
        const text = textOf(child).replace(/\s+/g, " ").trim();
        if (text === description) {
          found.push({
            rule: "duplicate-lede",
            file,
            line: lineAt(source, child.startIndex ?? 0),
            message: "page lede duplicates meta description; keep page descriptions in <head> only",
            snippet: text.length > 140 ? `${text.slice(0, 137)}...` : text,
            slot,
          });
        }
      }
      visit(child);
    }
  };
  visit(root);
  return found;
}

const pageRules: Partial<Record<HtmlRule, (file: string, source: string, root: Node) => Finding[]>> = {
  "above-h1": aboveH1,
  labels: labelsHtml,
  "footer-form": footerForm,
  "duplicate-lede": duplicateLede,
};

export function checkPage(page: Page, rules: ReadonlySet<HtmlRule>): Finding[] {
  return [...rules].flatMap((rule) => pageRules[rule]?.(page.file, page.source, page.root) ?? []);
}
