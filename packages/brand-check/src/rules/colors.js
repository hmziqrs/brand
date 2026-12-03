// Theme colors only. Flags Tailwind's numbered palette, colors typed in by hand inside utilities,
// black/white utilities and hex literals. One finding per pattern per line.

const property =
  "(?:bg|text|border(?:-[xytrbls])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder)"
const tailwindHues =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"

/** @type {readonly [RegExp, string][]} */
export const patterns = [
  [
    new RegExp(`\\b${property}-(?:${tailwindHues})-\\d{2,3}\\b`),
    "Tailwind's numbered palette; use a theme color (text-green, bg-muted …)",
  ],
  [new RegExp(`\\b${property}-\\[(?:#|rgb|hsl|oklch|oklab|lab|lch|color-mix)`), "a color typed in by hand; use a theme color"],
  [new RegExp(`\\b${property}-(?:black|white)\\b`), "black or white; use foreground / background"],
  [/(?<!href=)["'`\s(:]#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b(?![\w-])/, "a hex color; use a theme color"],
]

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
export function colors(file, source) {
  /** @type {import("../types.js").Finding[]} */
  const found = []
  source.split("\n").forEach((line, i) => {
    for (const [pattern, message] of patterns) {
      const m = line.match(pattern)
      if (m) found.push({ rule: "colors", file, line: i + 1, message, snippet: m[0].trim() })
    }
  })
  return found
}
