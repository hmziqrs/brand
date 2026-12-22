import type { Plugin } from "unified";
import type { Element, Root } from "hast";
import { drawFences, parseOutline, splitNote, type OutlineNode } from "./fence.ts";
import { el, lucide, text } from "./hast.ts";

export type FileTreeEntry = {
  name: string;
  note?: string;
  folder: boolean;
  children: FileTreeEntry[];
};

const listClass = "grid gap-x-8 px-4 py-3 font-mono text-code";
const flatColumns = "sm:grid-cols-[fit-content(60%)_minmax(0,1fr)]";
const foldColumns = "sm:grid-cols-2";
const nestedClass = "col-span-full ms-2 grid grid-cols-subgrid border-s ps-4";
const itemClass = "col-span-full grid grid-cols-subgrid";
const foldClass =
  "col-span-full grid grid-cols-subgrid [&::details-content]:col-span-full [&::details-content]:grid [&::details-content]:grid-cols-subgrid";
const foldRowClass =
  "col-span-full grid cursor-pointer list-none grid-cols-subgrid rounded-control outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden";
const foldNameClass = "transition-colors [summary:hover>&]:text-brand-ink";
const whenOpen = "[details:not([open])>summary_&]:hidden";
const chevronClass = "mt-1 shrink-0 text-muted-foreground *:[svg]:size-4";
const whenClosed = "[details[open]>summary_&]:hidden";
const nameClass =
  "flex min-w-0 items-start gap-2 py-1 wrap-anywhere text-foreground *:[svg]:mt-1 *:[svg]:size-4 *:[svg]:shrink-0";
const noteClass = "ps-6 pb-1 font-sans text-muted-foreground sm:py-1 sm:ps-0";

const branch = /^((?:│\s{3}|\s{4})*)[├└]─{2,}\s*(\S.*)$/;
const spacer = /^[│\s]*$/;
const drawn = /^[\s│|]*(?:[├└]|[|`]--)/m;

function entryOf(label: string): FileTreeEntry {
  const { name, note } = splitNote(label);
  return { name, folder: name.endsWith("/"), children: [], ...(note ? { note } : {}) };
}

function entryOfOutline({ label, children }: OutlineNode): FileTreeEntry {
  const entry = entryOf(label);
  return { ...entry, folder: entry.folder || children.length > 0, children: children.map(entryOfOutline) };
}

export function parseFileTree(source: string): FileTreeEntry[] | undefined {
  const roots: FileTreeEntry[] = [];
  const open: FileTreeEntry[] = [];
  const lines = source.split(/\r?\n/).filter((line) => !spacer.test(line));
  const first = lines[0];
  if (first === undefined || !lines.some((line) => branch.test(line))) return undefined;
  const base = branch.test(first) ? 0 : 1;
  if (base) open.push(entryOf(first));
  for (const line of lines.slice(base)) {
    const match = branch.exec(line);
    if (!match) return undefined;
    const depth = (match[1] ?? "").length / 4 + base;
    const parent = open[depth - 1];
    if (depth > 0 && !parent) return undefined;
    const entry = entryOf(match[2] ?? "");
    if (parent) parent.folder = true;
    (parent?.children ?? roots).push(entry);
    open.splice(depth, open.length, entry);
  }
  return base ? open.slice(0, 1) : roots;
}

const icons = {
  open: () =>
    lucide(
      "folder-open",
      el("path", {
        d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
      }),
    ),
  down: () => lucide("chevron-down", el("path", { d: "m6 9 6 6 6-6" })),
  right: () => lucide("chevron-right", el("path", { d: "m9 18 6-6-6-6" })),
  folder: () =>
    lucide(
      "folder",
      el("path", {
        d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
      }),
    ),
  file: () =>
    lucide(
      "file",
      el("path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" }),
      el("path", { d: "M14 2v4a2 2 0 0 0 2 2h4" }),
    ),
} as const;

function listOf(entries: FileTreeEntry[], className: string): Element {
  return el("ul", { class: className }, ...entries.map(itemOf));
}

function only(state: string, icon: Element): Element {
  return { ...icon, properties: { ...icon.properties, class: [icon.properties.class, state].join(" ") } };
}

function rowOf({ name, note, folder, children }: FileTreeEntry): Element[] {
  const folds = children.length > 0;
  const tone = folder ? "*:[svg]:text-primary" : "*:[svg]:text-muted-foreground";
  const label = el("span", { class: "min-w-0" }, text(name));
  const parts = folds
    ? [
        only(whenOpen, icons.open()),
        only(whenClosed, icons.folder()),
        label,
        el("span", { class: chevronClass }, only(whenOpen, icons.down()), only(whenClosed, icons.right())),
      ]
    : [folder ? icons.folder() : icons.file(), label];
  return [
    el("span", { class: [nameClass, tone, ...(folds ? [foldNameClass] : [])].join(" ") }, ...parts),
    ...(note ? [el("span", { class: noteClass }, text(note))] : []),
  ];
}

function itemOf(entry: FileTreeEntry): Element {
  const row = rowOf(entry);
  const parts = entry.children.length
    ? [
        el(
          "details",
          { open: true, class: foldClass },
          el("summary", { class: foldRowClass }, ...row),
          listOf(entry.children, nestedClass),
        ),
      ]
    : row;
  return el("li", { class: itemClass, dataKind: entry.folder ? "folder" : "file" }, ...parts);
}

function pathsOnly(entries: FileTreeEntry[]): boolean {
  return entries.every((entry) => !/\s/.test(entry.name) && pathsOnly(entry.children));
}

function entriesOf(source: string, lang: string): FileTreeEntry[] {
  const entries = parseFileTree(source);
  if (lang === "tree") return entries ?? (drawn.test(source) ? [] : parseOutline(source).map(entryOfOutline));
  return lang === "plaintext" && entries && pathsOnly(entries) ? entries : [];
}

function draw(source: string, lang: string): Element | undefined {
  const entries = entriesOf(source, lang);
  const columns = entries.some((entry) => entry.children.length > 0) ? foldColumns : flatColumns;
  return entries.length ? listOf(entries, `${listClass} ${columns}`) : undefined;
}

export const fileTree: Plugin<[], Root> = () => drawFences("file-tree", draw);
