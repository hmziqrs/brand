// No spaced-out uppercase labels and no mono labels (BRAND.md, type rules).
// A class list fails when it holds `uppercase` together with `font-mono` or a tracking class that spaces letters out.
// Tight or negative tracking (`tracking-tight`, `tracking-[-0.02em]`) is not a spaced-out label.

import { lineAt } from "../files.js"

export const message = "mono or spaced-out uppercase label; use type.label, type.kicker or type.small (sentence case, no mono)"

/** @param {string} token */
const utilityOf = (token) => {
  const parts = token.split(":")
  return /** @type {string} */ (parts.at(-1)).replace(/^!/, "").replace(/!$/, "")
}

/** @param {string} utility */
const spacesOut = (utility) =>
  utility.startsWith("tracking-") &&
  !/^tracking-(?:tight|tighter|normal|\[-[^\]]*\]|\(-[^)]*\))$/.test(utility) &&
  !utility.startsWith("-tracking-")

/**
 * True when one class list is a mono or tracked uppercase label.
 * @param {string} classes
 */
export function isLabel(classes) {
  const utilities = classes.split(/\s+/).filter(Boolean).map(utilityOf)
  if (!utilities.includes("uppercase")) return false
  return utilities.some((u) => u === "font-mono" || spacesOut(u))
}

/** @param {string} classes */
export const snippetOf = (classes) => {
  const text = classes.replace(/\s+/g, " ").trim()
  return text.length > 140 ? `${text.slice(0, 137)}...` : text
}

const attribute = /\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
const group = /\b(?:class|className|class:list)\s*=\s*\{|\b(?:cn|clsx|cx|twMerge|twJoin)\s*\(/g
const literal = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g
const apply = /@apply\s+([^;}]+)/g

/** @param {string} text */
const stripInterpolation = (text) => text.replace(/\$\{[^}]*\}/g, " ")

/**
 * From the opening bracket at `open`, the index after its matching close and every string literal inside.
 * @param {string} source
 * @param {number} open
 * @returns {{ end: number; strings: string[] }}
 */
function balanced(source, open) {
  const pairs = /** @type {Record<string, string>} */ ({ "{": "}", "(": ")", "[": "]" })
  const stack = [pairs[source[open]]]
  /** @type {string[]} */
  const strings = []
  let i = open + 1
  while (i < source.length && stack.length) {
    const c = source[i]
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1
      while (j < source.length && source[j] !== c) {
        if (source[j] === "\\") j++
        else if (c !== "`" && source[j] === "\n") break
        j++
      }
      strings.push(source.slice(i + 1, j))
      i = j + 1
      continue
    }
    if (c in pairs) stack.push(pairs[c])
    else if (c === stack.at(-1)) stack.pop()
    i++
  }
  return { end: i, strings }
}

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
export function labels(file, source) {
  /** @type {import("../types.js").Finding[]} */
  const found = []
  /** @type {[number, number][]} */
  const covered = []
  const inside = (/** @type {number} */ at) => covered.some(([s, e]) => at >= s && at < e)
  const seen = new Set()
  const report = (/** @type {number} */ at, /** @type {string} */ classes) => {
    const line = lineAt(source, at)
    if (seen.has(line)) return
    seen.add(line)
    found.push({ rule: "labels", file, line, message, snippet: snippetOf(classes) })
  }

  for (const m of source.matchAll(attribute)) {
    const at = m.index ?? 0
    covered.push([at, at + m[0].length])
    const classes = m[1] ?? m[2] ?? ""
    if (isLabel(classes)) report(at, classes)
  }
  for (const m of source.matchAll(group)) {
    const at = m.index ?? 0
    if (inside(at)) continue
    const { end, strings } = balanced(source, at + m[0].length - 1)
    covered.push([at, end])
    const classes = strings.map(stripInterpolation).join(" ")
    if (isLabel(classes)) report(at, classes)
  }
  for (const m of source.matchAll(literal)) {
    const at = m.index ?? 0
    if (inside(at)) continue
    const classes = stripInterpolation(m[1] ?? m[2] ?? m[3] ?? "")
    if (isLabel(classes)) report(at, classes)
  }
  for (const m of source.matchAll(apply)) {
    if (isLabel(m[1])) report(m.index ?? 0, m[1])
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
}
