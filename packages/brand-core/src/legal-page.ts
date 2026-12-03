import { slug } from "./scroll-spy"
import type { RichBlock } from "./rich-blocks"
import type { DateInput, Link, TocItem } from "./vocabulary"

/** One legal document: its tab, title (the last word in oxide), the short version, numbered sections and closing lines. */
export type LegalDoc = {
  id: string
  tab: string
  title: [string, string]
  /** "2026-05-20". */
  updated: string
  short: string
  sections: { id: string; title: string; blocks: RichBlock[] }[]
  /** The button that switches to the other document. */
  other: string
  /** Where the document's changes are listed. */
  history: string
  close: { label: string; href: string }
  ask: string
}

/** The id each of the document's sections carries, with its title, for the contents list. */
export const legalIds = (doc: LegalDoc): { id: string; label: string }[] => doc.sections.map((s) => ({ id: `${doc.id}-${slug(s.title)}`, label: s.title }))

/** The document after `id`, wrapping round: the one the "other" button opens. */
export function legalOther(docs: readonly LegalDoc[], id: string): LegalDoc {
  const i = docs.findIndex((d) => d.id === id)
  return docs[(i + 1) % docs.length]
}

/** One section of a legal document. `id` defaults to the title's slug. */
export type LegalDocumentSection = { id?: string; title: string; blocks: readonly RichBlock[] }

/**
 * One legal document on its own page: the title (its last words in oxide as
 * `accent`), when it last changed, the short version as `lede` (a boxed
 * summary), any `preamble` blocks before the first section, numbered
 * sections, and the closing lines (`ask` and a `close` link). `id` prefixes
 * every section id ("privacy-scope"); "" leaves them bare ("scope").
 */
export type LegalDocument = {
  id: string
  title: string
  accent?: string
  updated: DateInput
  lede?: string
  /** Paragraphs (or any rich blocks) after the short version and before section 1, unnumbered. */
  preamble?: readonly RichBlock[]
  sections: readonly LegalDocumentSection[]
  /** Where the document's changes are listed. */
  history?: string
  ask?: string
  close?: Link
}

/** A section's id inside its document: the prefix (when there is one), then its own id or the title's slug. */
export const legalSectionId = (doc: Pick<LegalDocument, "id">, section: LegalDocumentSection): string => {
  const own = section.id ?? slug(section.title)
  return doc.id ? `${doc.id}-${own}` : own
}

/** The document's contents: each section's id and title. */
export const legalContents = (doc: LegalDocument): TocItem[] => doc.sections.map((s) => ({ id: legalSectionId(doc, s), label: s.title }))

/** A tabbed page's document as a page of its own. Section ids stay the ones `legalIds` gives. */
export function toLegalDocument(doc: LegalDoc): LegalDocument {
  const [title, accent] = doc.title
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
  }
}
