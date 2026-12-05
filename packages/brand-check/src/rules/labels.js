// No spaced-out uppercase labels and no mono labels (BRAND.md, type rules).
// A class list fails when it holds `uppercase` together with `font-mono` or a tracking class that spaces letters out.
// Tight or negative tracking (`tracking-tight`, `tracking-[-0.02em]`) is not a spaced-out label.

import { classLists } from "../classes.js"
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

/**
 * @param {string} file
 * @param {string} source
 * @returns {import("../types.js").Finding[]}
 */
export function labels(file, source) {
  /** @type {import("../types.js").Finding[]} */
  const found = []
  const seen = new Set()
  const report = (/** @type {number} */ at, /** @type {string} */ classes) => {
    const line = lineAt(source, at)
    if (seen.has(line)) return
    seen.add(line)
    found.push({ rule: "labels", file, line, message, snippet: snippetOf(classes) })
  }

  for (const list of classLists(source)) {
    if (isLabel(list.text)) report(list.at, list.text)
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
}
