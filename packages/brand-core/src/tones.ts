import type { Hue } from "./color"

/**
 * Every color a brand component can take: the seven supporting colors plus
 * orange, and the status roles that point at them.
 */
export type Tone = Hue | "success" | "warning" | "info" | "destructive"

/*
 * Class names are written out in full so Tailwind can find them.
 * Soft fill: 10% of the color behind text in the same color (20% in dark mode).
 * Every pair here is measured by `bun run check:contrast`.
 */
export const softTone: Record<Tone, string> = {
  red: "bg-red/10 text-red dark:bg-red/20",
  orange: "bg-orange/10 text-orange dark:bg-orange/20",
  yellow: "bg-yellow/10 text-yellow dark:bg-yellow/20",
  green: "bg-green/10 text-green dark:bg-green/20",
  teal: "bg-teal/10 text-teal dark:bg-teal/20",
  blue: "bg-blue/10 text-blue dark:bg-blue/20",
  purple: "bg-purple/10 text-purple dark:bg-purple/20",
  pink: "bg-pink/10 text-pink dark:bg-pink/20",
  success: "bg-success/10 text-success dark:bg-success/20",
  warning: "bg-warning/10 text-warning dark:bg-warning/20",
  info: "bg-info/10 text-info dark:bg-info/20",
  destructive: "bg-destructive/10 text-destructive dark:bg-destructive/20",
}

/** Text and icon color only. */
export const textTone: Record<Tone, string> = {
  red: "text-red",
  orange: "text-orange",
  yellow: "text-yellow",
  green: "text-green",
  teal: "text-teal",
  blue: "text-blue",
  purple: "text-purple",
  pink: "text-pink",
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  destructive: "text-destructive",
}

/**
 * The colors a topic (category) can take: supporting hues that are never a
 * status color, so a topic never reads as success, warning or an error.
 */
export type CategoryTone = "teal" | "purple" | "pink"

export const categoryTones: readonly CategoryTone[] = ["teal", "purple", "pink"]

/** FNV-1a over the lowercased, trimmed name: the same name gets the same color on every page and every build. */
function nameHash(name: string): number {
  let h = 0x811c9dc5
  for (const ch of name.trim().toLowerCase()) {
    h ^= ch.codePointAt(0) ?? 0
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** A topic's color, picked from `palette` by its name. Stable across builds; never outside the palette. */
export function toneFor(name: string, palette: readonly CategoryTone[] = categoryTones): CategoryTone {
  const tones = palette.length ? palette : categoryTones
  return tones[nameHash(name) % tones.length]
}
