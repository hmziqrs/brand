// Spacing on the 4px grid and text on the type scale (BRAND.md, spacing and type rules).
// Fails on half steps (`p-1.5`, `-mt-0.5`, `size-3.5`), px/rem padding, margin or gap (`gap-[18px]`) and px/rem text (`text-[13px]`).
// em, cqw and % values are recipe geometry and pass; so do positioning offsets and layout widths (`top-[0.4rem]`, `max-w-[46rem]`).

import { lineAt } from "../files.js"

export const message = "off the 4px grid or type scale; use a whole spacing step and a text token (text-xs to text-xl, text-section, text-title)"

const rhythm = "p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y"
const box = "size|h|w|min-h|min-w|max-h|max-w"

const half = new RegExp(`(?<![\\w-])-?(?:${rhythm}|${box})-\\d*\\.5(?![\\w.])`, "g")
const fixed = new RegExp(`(?<![\\w-])-?(?:${rhythm})-\\[-?\\d*\\.?\\d+(?:px|rem)\\]`, "g")
const text = /(?<![\w-])text-\[\d*\.?\d+(?:px|rem)\]/g

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
export function scale(file, source) {
  /** @type {import("../types.js").Finding[]} */
  const found = []
  for (const pattern of [half, fixed, text]) {
    for (const m of source.matchAll(pattern)) {
      found.push({ rule: "scale", file, line: lineAt(source, m.index ?? 0), message, snippet: m[0] })
    }
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
}
