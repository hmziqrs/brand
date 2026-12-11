import { slug } from "./scroll-spy.ts";
import type { RichBlock } from "./rich-blocks.ts";
import type { DateInput, Link, TocItem } from "./vocabulary.ts";

export type LegalDoc = {
  id: string;
  tab: string;
  title: [string, string];
  updated: string;
  short: string;
  sections: { id: string; title: string; blocks: RichBlock[] }[];
  other: string;
  history: string;
  close: { label: string; href: string };
  ask: string;
};

export const legalIds = (doc: LegalDoc): { id: string; label: string }[] =>
  doc.sections.map((s) => ({ id: `${doc.id}-${slug(s.title)}`, label: s.title }));

export function legalOther(docs: readonly LegalDoc[], id: string): LegalDoc {
  const i = docs.findIndex((d) => d.id === id);
  const other = docs[(i + 1) % docs.length];
  if (!other) throw new Error("legalOther requires at least one document");
  return other;
}

export type LegalDocumentSection = { id?: string; title: string; blocks: readonly RichBlock[] };

export type LegalDocument = {
  id: string;
  title: string;
  accent?: string;
  updated: DateInput;
  lede?: string;
  preamble?: readonly RichBlock[];
  sections: readonly LegalDocumentSection[];
  history?: string;
  ask?: string;
  close?: Link;
};

export const legalSectionId = (doc: Pick<LegalDocument, "id">, section: LegalDocumentSection): string => {
  const own = section.id ?? slug(section.title);
  return doc.id ? `${doc.id}-${own}` : own;
};

export const legalContents = (doc: LegalDocument): TocItem[] =>
  doc.sections.map((s) => ({ id: legalSectionId(doc, s), label: s.title }));

export function toLegalDocument(doc: LegalDoc): LegalDocument {
  const [title, accent] = doc.title;
  return {
    id: doc.id,
    title: title.trim(),
    accent: accent.trim() || undefined,
    updated: doc.updated,
    lede: doc.short || undefined,
    sections: doc.sections.map((s) => ({ id: slug(s.title), title: s.title, blocks: s.blocks })),
    history: doc.history || undefined,
    ask: doc.ask || undefined,
    close: doc.close?.href ? { label: doc.close.label, href: doc.close.href } : undefined,
  };
}
