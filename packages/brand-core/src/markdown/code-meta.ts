import type { Plugin } from "unified";
import { visit } from "unist-util-visit";
import type { Element, ElementContent, Root } from "hast";
import type { HighlighterCore, LanguageInput } from "shiki/core";
import { BRAND_BASE_LOCALE, BRAND_LOCALES } from "../i18n/packs.ts";
import { loadCustomShikiLangs, loadShikiLangAsync, sharedShikiHighlighter, tokenizeCached } from "../shiki-shared.ts";
import { copyLabels, fileLocale, type CopyLabels, type MarkdownFile } from "./copy-labels.ts";
import { el, text } from "./hast.ts";
import { brandLangLoaders, canonicalLang, unwrapGrammar, type BrandLang } from "./lang-loaders.ts";

export const blockClass = "relative overflow-hidden rounded-card border";
export const barClass = "flex h-10 items-center justify-between gap-4 border-b pe-2 ps-4";
const preClass =
  "overflow-x-auto px-4 py-4 font-mono outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset text-code text-(--code-foreground)";

export type CodeMetaOptions = {
  langs?: LanguageInput[];
  copyLabel?: string;
  copiedLabel?: string;
  locale?: string;
  locales?: readonly string[];
  baseLocale?: string;
};

export type FenceMeta = {
  title?: string;
  highlight: number[];
  ranges: [number, number][];
};

export function parseFenceMeta(meta?: string | null): FenceMeta {
  const source = meta ?? "";
  const quoted = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)'|(\S+))/.exec(source);
  const title = quoted?.[1] ?? quoted?.[2] ?? quoted?.[3];
  const ranges: [number, number][] = [];
  for (const match of source.matchAll(/\{([^}]*)\}/g)) {
    for (const part of (match[1] ?? "").split(",")) {
      const range = /^\s*(\d+)(?:\s*(?:-|\.\.|:)+\s*(\d+))?\s*$/.exec(part);
      if (!range) continue;
      const from = Number(range[1]);
      const to = range[2] ? Number(range[2]) : from;
      if (!Number.isInteger(from) || from < 1) continue;
      ranges.push([from, Math.max(from, to)]);
    }
  }
  const highlight = [
    ...new Set(ranges.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i))),
  ].sort((a, b) => a - b);
  return { ...(title !== undefined ? { title } : {}), highlight, ranges };
}

type Token = { content: string; color?: string };

function tokenize(highlighter: HighlighterCore, code: string, lang: string | undefined): Token[][] {
  const canonical = canonicalLang(lang);
  if (canonical && canonical !== "plaintext") {
    try {
      return tokenizeCached(highlighter, code, canonical);
    } catch {}
  }
  return code.split("\n").map((line) => [{ content: line }]);
}

function copyButton(labels: CopyLabels, source: string): Element {
  return el(
    "button",
    {
      type: "button",
      dataSlot: "copy-button",
      "aria-label": labels.copy,
      dataCopyText: source,
      dataCodeCopy: "",
      dataCopyLabel: labels.copy,
      dataCopiedLabel: labels.copied,
      class: "shrink-0",
    },
    el(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        width: "16",
        height: "16",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
      },
      el("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }),
      el("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }),
    ),
  );
}

export function fenceMetaOf(code: Element): string | undefined {
  const data = code.data as { meta?: unknown } | undefined;
  if (typeof data?.meta === "string") return data.meta;
  const fromData = code.properties.dataMeta;
  if (typeof fromData === "string") return fromData;
  const fromAttr = code.properties["data-meta"];
  if (typeof fromAttr === "string") return fromAttr;
  const direct = code.properties.meta;
  return typeof direct === "string" ? direct : undefined;
}

function loadBrandLang(lang: string | undefined): Promise<void> {
  const canonical = canonicalLang(lang);
  if (!canonical || canonical === "plaintext" || !Object.hasOwn(brandLangLoaders, canonical)) return Promise.resolve();
  return loadShikiLangAsync(canonical, () => brandLangLoaders[canonical as BrandLang]().then(unwrapGrammar));
}

type FenceEntry = {
  pre: Element;
  at: { parent: Element | Root; index: number };
  lang: string | undefined;
  meta: FenceMeta;
};

function renderFence(fence: FenceEntry, highlighter: HighlighterCore, labels: CopyLabels): void {
  const source = fence.pre.children
    .filter((child): child is Element => child.type === "element" && child.tagName === "code")
    .flatMap((code) => code.children)
    .map((child) => (child.type === "text" ? child.value : ""))
    .join("")
    .replace(/\n$/, "");
  const canonical = canonicalLang(fence.lang);
  const lines = source.split("\n");
  const tokenLines = tokenize(highlighter, source, fence.lang);
  const highlighted = fence.meta.highlight.length > 0 ? new Set(fence.meta.highlight) : undefined;
  const tokens: ElementContent[] = [];
  for (let i = 0; i < tokenLines.length; i++) {
    const line = tokenLines[i] ?? [];
    if (i) tokens.push(text("\n"));
    const raw = lines[i] ?? "";
    const diff =
      canonical === "diff" && raw.startsWith("+")
        ? "add"
        : canonical === "diff" && raw.startsWith("-")
          ? "remove"
          : undefined;
    const spans: ElementContent[] = line.map((token) =>
      token.color
        ? el("span", { style: `color:${token.color}` }, text(token.content))
        : el("span", {}, text(token.content)),
    );
    tokens.push(
      el(
        "span",
        {
          class: "code-line",
          dataLine: i + 1,
          ...(highlighted?.has(i + 1) ? { dataHighlighted: "true" } : {}),
          ...(diff ? { dataDiff: diff } : {}),
        },
        ...(spans.length ? spans : [text(raw)]),
      ),
    );
  }
  fence.pre.properties = { tabIndex: 0, class: preClass };
  fence.pre.children = [el("code", {}, ...tokens)];
  fence.at.parent.children[fence.at.index] = el(
    "div",
    { dataSlot: "code-block", class: blockClass },
    el(
      "div",
      { class: barClass },
      fence.meta.title
        ? el("span", { class: "text-xs text-muted-foreground" }, text(fence.meta.title))
        : el("span", {}),
      copyButton(labels, source),
    ),
    fence.pre,
  );
}

function labelsFor(options: CodeMetaOptions, file: MarkdownFile): CopyLabels {
  const locale =
    options.locale ?? fileLocale(file, options.locales ?? BRAND_LOCALES) ?? options.baseLocale ?? BRAND_BASE_LOCALE;
  const words = copyLabels(locale);
  return { copy: options.copyLabel ?? words.copy, copied: options.copiedLabel ?? words.copied };
}

function collectFences(tree: Root): FenceEntry[] {
  const fences: FenceEntry[] = [];
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "pre" || index === undefined || !parent) return;
    const code = node.children[0];
    if (!code || code.type !== "element" || code.tagName !== "code") return;
    const language = (code.properties.className ?? []).find(
      (name): name is string => typeof name === "string" && name.startsWith("language-"),
    );
    const meta = fenceMetaOf(code);
    if (!language && !meta) return;
    fences.push({
      pre: node,
      at: { parent, index },
      lang: language?.slice("language-".length),
      meta: parseFenceMeta(meta),
    });
  });
  return fences;
}

export const codeMeta: Plugin<[CodeMetaOptions?], Root> = function (options = {}) {
  const extraLangs = options.langs ?? [];

  return async (tree, file) => {
    const fences = collectFences(tree);
    if (!fences.length) return;
    const highlighter = sharedShikiHighlighter();
    if (extraLangs.length) await loadCustomShikiLangs(extraLangs);
    await Promise.all(fences.map((fence) => loadBrandLang(fence.lang)));
    const labels = labelsFor(options, file);
    for (const fence of fences) renderFence(fence, highlighter, labels);
  };
};
