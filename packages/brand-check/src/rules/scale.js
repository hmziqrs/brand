// Spacing, type, corners and shadows on the brand's closed token set (BRAND.md sections 5 and 9).
// `scale` fails on everything off the set; `scale-names` fails on the stock radius and shadow names theme.css aliases, which stock ui may keep.
// Recipe geometry passes: em, cqw, pt and % values, `leading-none`, and positioning offsets and layout widths.

import { blankComments, classLists } from "../classes.js"
import { lineAt } from "../files.js"
import { cssRegions } from "./colors.js"

export const message = "off the 11 spacing steps (0 1 2 3 4 6 8 12 16 24 32); a value between two steps goes to the larger one"
const messages = {
  padding: "padding is a whole step; only margins take px",
  type: "text off the 13 styles (text-xs, -sm, -code, -base, -body, -lg, -lede, -xl, -section, -headline, -title, -figure, -display)",
  leading: "line height comes from the text style; only leading-none on glyph boxes",
  tracking: "letter spacing comes from the text style",
  weight: "weight is font-normal, font-medium or font-semibold",
  family: "font is font-sans, font-heading or font-mono (code only), and weight font-normal, font-medium or font-semibold",
  radius: "radius is a role: rounded-button, -control, -card, -overlay, -pill or -none",
  shadow: "shadow is shadow-none, shadow-raised or shadow-overlay",
  names: "stock radius or shadow name; use the role (rounded-button, -control, -card, -overlay, -pill; shadow-raised, -overlay)",
}

const rhythm = "p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y"
const box = "size|h|w|min-h|min-w|max-h|max-w"
const half = new RegExp(`(?<![\\w-])-?(?:${rhythm}|${box})-\\d*\\.5(?![\\w.])`, "g")
const fixed = new RegExp(`(?<![\\w-])-?(?:${rhythm})-\\[-?\\d*\\.?\\d+(?:px|rem)\\]`, "g")

const steps = new Set(["0", "1", "2", "3", "4", "6", "8", "12", "16", "24", "32"])
const side = "(?:-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?"
const spacing = new RegExp(`^-?(?:${rhythm})-(\\d+)$`)
const paddingPx = /^(?:p|px|py|ps|pe|pt|pr|pb|pl)-px$/
const namedSize = /^text-[2-9]xl$/
const arbitrarySize = /^text-\[(.+)\]$/
const leading = /^leading-(?:[\w.]+|\[[^\]\s]+\])$/
const tracking = /^-?tracking-(?:[\w.]+|\[[^\]\s]+\])$/
const weight = /^font-(?:thin|extralight|light|bold|extrabold|black|\[\d[^\]]*\])$/
const font = /^font-(?!stretch-|features-|(?:family|size|weight|style|variant|kerning|synthesis|display|optical-sizing|feature-settings|variation-settings)$)[\w[(]/
const brandFont = /^font-(?:normal|medium|semibold|sans|heading|mono)$/
const radiusRole = new RegExp(`^rounded${side}-(?:button|control|card|overlay|pill|none|full|\\(--[\\w-]+\\))$`)
const roundedAny = new RegExp(`^rounded${side}-[\\w[(]`)
const shadowRole = /^shadow-(?:none|raised|overlay)$/
const typeProperty = /^\[(?:font-size|line-height|letter-spacing|font-weight):(.+)\]$/
const bareRadius = new RegExp(`^rounded${side}$`)
const arbitraryRadius = new RegExp(`^rounded${side}-\\[(.+)\\]$`)
const namedRadius = new RegExp(`^rounded${side}-(?:xs|sm|md|lg|xl|2xl|3xl|4xl)$`)
const namedShadow = /^shadow-(?:2xs|xs|sm|md|lg|xl|2xl)$/
const shapeProperty = /^\[(border-radius|box-shadow):(.+)\]$/
const roleRadius = /var\(--radius-(?:button|control|card|overlay|pill)\)/
const stockRadius = /var\(--radius-(?:xs|sm|md|lg|xl|2xl|3xl|4xl)\)/

const looksLikeClasses = (/** @type {string} */ text) => {
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  return tokens.length > 0 && tokens.every((t) => /^[!-]?[a-z0-9@[\]()&>*:_/.%#,=+'"~|-]+$/.test(t)) && tokens.some((t) => t.includes("-"))
}
const geometry = (/** @type {string} */ value) => /\d(?:em|cqw|cqi|cqh|pt|%)(?![\w])/.test(value.replace(/rem/g, ""))
const colorValue = /^(?:color:|var\(--(?!text)|#|oklch|rgb|hsl)/

/** @param {string} token */
function utilityOf(token) {
  let depth = 0
  let cut = -1
  for (let i = 0; i < token.length; i++) {
    const c = token[i]
    if (c === "[" || c === "(") depth++
    else if (c === "]" || c === ")") depth--
    else if (c === ":" && depth === 0) cut = i
  }
  return token.slice(cut + 1).replace(/^!/, "").replace(/!$/, "")
}

/**
 * @param {string} u
 * @param {boolean} strong the token sits in a class attribute, a class helper call or `@apply`
 * @returns {{ rule: "scale" | "scale-names"; message: string } | null}
 */
function judge(u, strong) {
  const scale = (/** @type {string} */ text) => ({ rule: /** @type {const} */ ("scale"), message: text })
  const names = { rule: /** @type {const} */ ("scale-names"), message: messages.names }
  const step = u.match(spacing)
  if (step) return steps.has(step[1]) ? null : scale(message)
  if (paddingPx.test(u)) return scale(messages.padding)
  if (namedSize.test(u)) return scale(messages.type)
  const size = u.match(arbitrarySize)
  if (size) return colorValue.test(size[1]) || !/\d/.test(size[1]) || geometry(size[1]) ? null : scale(messages.type)
  if (leading.test(u)) return u === "leading-none" ? null : scale(messages.leading)
  if (tracking.test(u)) return scale(messages.tracking)
  if (weight.test(u)) return scale(messages.weight)
  if (font.test(u) && !brandFont.test(u)) return scale(messages.family)
  const typed = u.match(typeProperty)
  if (typed) return geometry(typed[1]) ? null : scale(messages.type)
  if (bareRadius.test(u)) return strong ? scale(messages.radius) : null
  const radius = u.match(arbitraryRadius)
  if (radius) {
    if (/^(?:inherit|[\d.]+%|[\d.]+em)$/.test(radius[1]) || roleRadius.test(radius[1])) return null
    return stockRadius.test(radius[1]) && !/var\(--radius\)/.test(radius[1]) ? names : scale(messages.radius)
  }
  if (namedRadius.test(u)) return names
  if (roundedAny.test(u) && !radiusRole.test(u)) return scale(messages.radius)
  if (u.startsWith("shadow-[")) return scale(messages.shadow)
  if (namedShadow.test(u)) return names
  if (u === "shadow") return strong ? names : null
  if (/^shadow-[\w(]/.test(u) && !shadowRole.test(u)) return scale(messages.shadow)
  const shape = u.match(shapeProperty)
  if (shape) {
    if (shape[1] === "box-shadow") return scale(messages.shadow)
    return geometry(shape[2]) || roleRadius.test(shape[2]) ? null : scale(messages.radius)
  }
  return null
}

const declaration = /(?<![\w-])(border(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius|box-shadow)\s*:\s*([^;}\n]+)/g
const typeDeclaration = /(?<![\w-])(font-weight|font-size)\s*:\s*([^;{}]+)(?=[;}]|$)/g
const brandWeight = /^(?:inherit|initial|unset|normal|var\(--font-weight-(?:normal|medium|semibold)\))$/
const fixedSize = /\d(?:px|rem|vw|vh|vmin|vmax|svh|dvh|lvh)(?![\w])/
const style = /<style\b[^>]*>([\s\S]*?)<\/style>/g

/** @param {string} value */
function radiusPasses(value) {
  return value
    .split(/[\s/]+/)
    .filter(Boolean)
    .every((part) => /^(?:0|inherit|initial|unset|9999px|999px|[\d.]+(?:%|em|cqw|cqi|cqh))$/.test(part) || /^var\(--radius-(?:button|control|card|overlay|pill)\)$/.test(part))
}

/** @param {string} value */
function shadowPasses(value) {
  if (/^(?:none|inherit|initial|unset|var\(--shadow-(?:raised|overlay)\))$/.test(value)) return true
  if (/^0 0 0 [\d.]+px\b/.test(value) && !value.includes("inset")) return true
  return value.includes("cqw") && !/\d(?:px|rem|em)\b/.test(value.replace(/\b0 /g, ""))
}

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
function scan(file, source) {
  const css = file.endsWith(".css")
  const text = blankComments(source, css)
  /** @type {import("../types.js").Finding[]} */
  const found = []
  for (const pattern of [half, fixed]) {
    for (const m of source.matchAll(pattern)) {
      found.push({ rule: "scale", file, line: lineAt(source, m.index ?? 0), message, snippet: m[0] })
    }
  }
  for (const list of classLists(text, { calls: ["cn", "clsx", "cx", "twMerge", "twJoin", "tv"] })) {
    if (list.kind === "literal" && !looksLikeClasses(list.text)) continue
    const strong = list.kind !== "literal"
    for (const part of list.parts) {
      for (const m of part.text.matchAll(/\S+/g)) {
        const utility = utilityOf(m[0])
        const verdict = judge(utility, strong)
        if (verdict) found.push({ ...verdict, file, line: lineAt(source, part.at + (m.index ?? 0)), snippet: utility })
      }
    }
  }
  const blocks = css ? [{ at: 0, body: text }] : [...text.matchAll(style)].map((m) => ({ at: (m.index ?? 0) + m[0].indexOf(m[1]), body: m[1] }))
  for (const { at, body } of blocks) {
    for (const m of body.matchAll(declaration)) {
      const value = m[2].replace(/\s*!important\s*$/, "").trim()
      const shadow = m[1] === "box-shadow"
      if (shadow ? shadowPasses(value) : radiusPasses(value)) continue
      found.push({ rule: "scale", file, line: lineAt(source, at + (m.index ?? 0)), message: shadow ? messages.shadow : messages.radius, snippet: `${m[1]}: ${value}` })
    }
  }
  for (const { at, body } of cssRegions(file, text)) {
    for (const m of body.matchAll(typeDeclaration)) {
      const value = m[2].replace(/\s*!important\s*$/, "").trim()
      const weight = m[1] === "font-weight"
      if (weight ? brandWeight.test(value) : geometry(value) || !fixedSize.test(value)) continue
      found.push({ rule: "scale", file, line: lineAt(source, at + (m.index ?? 0)), message: weight ? messages.weight : messages.type, snippet: `${m[1]}: ${value}` })
    }
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
}

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
export const scale = (file, source) => scan(file, source).filter((f) => f.rule === "scale")

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
export const scaleNames = (file, source) => scan(file, source).filter((f) => f.rule === "scale-names")
