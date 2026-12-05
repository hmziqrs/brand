/**
 * Class-string recipes every kit piece shares, written out in full so
 * Tailwind finds them. One recipe per role: a piece never re-types these.
 */

/** Type roles. `label` names a group ("On this page", "Written by"); `kicker` sits only over a section h2, never over an h1. */
export const type = {
  display: "text-display font-medium text-balance",
  title: "text-title font-medium text-balance",
  headline: "text-headline font-medium text-balance",
  section: "text-section font-medium text-balance",
  band: "text-4xl md:text-[3.25rem] leading-[1.02] font-medium tracking-[-0.04em] text-balance",
  item: "text-lg font-medium",
  lede: "text-lg leading-relaxed text-muted-foreground max-w-prose",
  body: "text-base leading-relaxed",
  small: "text-sm text-muted-foreground",
  label: "text-sm font-medium text-muted-foreground",
  kicker: "text-sm font-medium text-primary",
  number: "font-medium tabular-nums text-primary",
} as const

export type TypeRole = keyof typeof type

/**
 * The named font sizes theme.css adds (`--text-<name>`), so a class merger
 * treats `text-display` as a size and keeps it next to a `text-<color>`.
 * A test keeps this list in step with theme.css.
 */
export const typeSizes = ["display", "title", "headline", "section", "figure"] as const

export type TypeSize = (typeof typeSizes)[number]

/** The focus ring: color only, nothing moves. */
export const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

/** The reading measure, set on the text element, never on the page wrapper. */
export const measure = "max-w-[46rem]"

/** The contents rail beside a reading column (legal, posts, docs). */
export const rail = "lg:grid lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16"

/** Icon sizes on the 4px grid: logos and line icons size-4, tiles and lone icons size-5. */
export const iconSize = { logo: "size-4", line: "size-4", tile: "size-5", lone: "size-5" } as const
