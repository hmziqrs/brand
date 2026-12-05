// Theme colors only. Flags Tailwind's numbered palette, colors typed in by hand inside utilities,
// black/white utilities and hex literals (one finding per pattern per line), and CSS colors typed in by hand:
// color functions with literal channels and named colors, in .css, <style> blocks and style attributes. Print rules may use black and white.

import { blankComments } from "../classes.js"
import { lineAt } from "../files.js"

const property =
  "(?:bg|text|border(?:-[xytrbls])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder)"
const tailwindHues =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"
const named =
  "aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen"

/** @type {readonly [RegExp, string][]} */
export const patterns = [
  [
    new RegExp(`\\b${property}-(?:${tailwindHues})-\\d{2,3}\\b`),
    "Tailwind's numbered palette; use a theme color (text-green, bg-muted …)",
  ],
  [
    new RegExp(`\\b${property}-\\[(?:color:)?(?:#|rgb|hsl|hwb|oklch|oklab|lab|lch|color\\(|color-mix|(?:${named})(?![\\w-]))`),
    "a color typed in by hand; use a theme color",
  ],
  [new RegExp(`\\b${property}-(?:black|white)\\b`), "black or white; use foreground / background"],
  [/(?<!href=)["'`\s(:]#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b(?![\w-])/, "a hex color; use a theme color"],
  [/["'`](?:rgba?|hsla?|hwb|oklch|oklab|lab|lch)\(\s*[\d.]/, "a color typed in by hand; use a theme color"],
]

const cssMessage = "a color typed in by hand in CSS; use a theme variable (var(--primary), var(--muted-foreground) …)"
const colorFunction = /(?<![\w-])(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\((?!\s*from\s+var\()/i
const namedColor = new RegExp(`(?<![\\w-])(?:${named})(?![\\w-])`, "i")
const colorProperty =
  /^(?:--[\w-]+|color|background(?:-color|-image)?|border(?:-[a-z-]+)?|outline(?:-color)?|fill|stroke|stop-color|flood-color|lighting-color|box-shadow|text-shadow|text-decoration(?:-color)?|caret-color|accent-color|column-rule(?:-color)?|scrollbar-color|filter|-webkit-text-fill-color|-webkit-text-stroke(?:-color)?)$/i
const declaration = /(?<![\w-])(--[\w-]+|-?[a-z][a-z-]*)\s*:\s*([^;{}]+)(?=[;}]|$)/g
const style = /<style\b[^>]*>([\s\S]*?)<\/style>/g
const styleAttribute = /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/g

/**
 * CSS regions of a file with their offsets: the whole of a .css file, else <style> blocks and style attributes.
 * @param {string} file
 * @param {string} text
 */
export function cssRegions(file, text) {
  if (file.endsWith(".css")) return [{ at: 0, body: text }]
  if (/\.tsx?$/.test(file)) return []
  return [
    ...[...text.matchAll(style)].map((m) => ({ at: (m.index ?? 0) + m[0].indexOf(m[1]), body: m[1] })),
    ...[...text.matchAll(styleAttribute)].map((m) => {
      const body = m[1] ?? m[2] ?? ""
      return { at: (m.index ?? 0) + m[0].length - 1 - body.length, body }
    }),
  ]
}

/**
 * The source with every `@media print { … }` block blanked, offsets kept.
 * @param {string} text
 */
function blankPrint(text) {
  let out = text
  for (const m of text.matchAll(/@media\s+print\s*\{/g)) {
    let depth = 1
    let i = (m.index ?? 0) + m[0].length
    while (i < text.length && depth) {
      if (text[i] === "{") depth++
      else if (text[i] === "}") depth--
      i++
    }
    out = out.slice(0, m.index) + text.slice(m.index, i).replace(/[^\n]/g, " ") + out.slice(i)
  }
  return out
}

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
  for (const { at, body } of cssRegions(file, blankPrint(blankComments(source, file.endsWith(".css"))))) {
    for (const m of body.matchAll(declaration)) {
      if (!colorProperty.test(m[1])) continue
      const value = m[2].replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, "")
      if (!colorFunction.test(value) && !namedColor.test(value)) continue
      const line = lineAt(source, at + (m.index ?? 0))
      if (found.some((f) => f.line === line)) continue
      found.push({ rule: "colors", file, line, message: cssMessage, snippet: `${m[1]}: ${m[2].replace(/\s+/g, " ").trim()}` })
    }
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
}
