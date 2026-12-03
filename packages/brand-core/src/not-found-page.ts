/**
 * A 404 page's words: the title and lede, then (each optional) the status
 * and host, the way home and to the docs, the hint under the art, and a few
 * pages that answer most of what brings people. Every part but `title` and
 * `lede` shows only when given.
 */
export type NotFoundPageData = {
  title: string
  lede: string
  /** "404": drawn as the art beside the words. */
  status?: string
  host?: string
  home?: { label: string; href: string }
  docs?: { label: string; href: string }
  /** A small line under the art. */
  hint?: string
  next?: {
    title?: string
    command?: string
    line?: string
    pages?: { title: string; dek: string; meta: string; href: string }[]
  }
}

/** @deprecated Same as `NotFoundPageData`, whose fields past `title` and `lede` are all optional now. */
export type NotFoundPageInput = NotFoundPageData
