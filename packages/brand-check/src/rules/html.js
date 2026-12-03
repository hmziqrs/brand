// Rules on built pages: nothing visible above the page's h1, and no mono or tracked uppercase labels in rendered classes.
import { parseDocument } from "htmlparser2"
import { lineAt } from "../files.js"
import { isLabel, message as labelMessage, snippetOf } from "./labels.js"

/**
 * @typedef {{ type: string; name?: string; data?: string; attribs?: Record<string, string>;
 *   children?: Node[]; parent?: Node | null; startIndex?: number | null }} Node
 */

const skippedTags = new Set(["header", "nav", "script", "style", "template", "noscript", "title", "desc"])

/** @param {Node} node @param {string} rule */
const allows = (node, rule) => (node.attribs?.["data-brand-allow"] ?? "").split(/\s+/).includes(rule)

/** @param {Node} node */
function hiddenFromReaders(node) {
  const a = node.attribs ?? {}
  if ("hidden" in a) return true
  if (a["aria-hidden"] === "true") return true
  if ((a.class ?? "").split(/\s+/).includes("sr-only")) return true
  if (/display\s*:\s*none/i.test(a.style ?? "")) return true
  return false
}

/** @param {Node | null | undefined} node */
function slotOf(node) {
  for (let n = node; n; n = n.parent) if (n.attribs?.["data-slot"]) return n.attribs["data-slot"]
  return undefined
}

/**
 * @param {Node} node
 * @param {(n: Node) => boolean} test
 * @returns {Node | undefined}
 */
function find(node, test) {
  for (const child of node.children ?? []) {
    if (child.type === "tag" && test(child)) return child
    const hit = find(child, test)
    if (hit) return hit
  }
  return undefined
}

/**
 * @param {string} file
 * @param {string} source
 * @param {Node} root
 * @returns {import("../types.js").Finding[]}
 */
function aboveH1(file, source, root) {
  const scope = find(root, (n) => n.name === "main") ?? find(root, (n) => n.name === "body") ?? root
  if (!find(scope, (n) => n.name === "h1")) return []
  /** @type {Map<Node | string, { at: number; texts: string[]; slot?: string }>} */
  const groups = new Map()
  let done = false
  /** @param {Node} node */
  const visit = (node) => {
    for (const child of node.children ?? []) {
      if (done) return
      if (child.type === "text") {
        const text = (child.data ?? "").replace(/\s+/g, " ").trim()
        if (!text) continue
        const slot = slotOf(node)
        const key = slot ?? node
        const group = groups.get(key) ?? { at: child.startIndex ?? 0, texts: [], slot }
        group.texts.push(text)
        groups.set(key, group)
        continue
      }
      if (child.type !== "tag" && child.type !== "script" && child.type !== "style") continue
      if (child.name === "h1") {
        done = true
        return
      }
      if (skippedTags.has(child.name ?? "") || child.type !== "tag") {
        if (find(child, (n) => n.name === "h1")) visit(child)
        continue
      }
      if (hiddenFromReaders(child) || allows(child, "above-h1")) {
        if (find(child, (n) => n.name === "h1")) visit(child)
        continue
      }
      visit(child)
    }
  }
  visit(scope)
  return [...groups.values()].map(({ at, texts, slot }) => {
    const text = texts.join(" ")
    return {
      rule: /** @type {const} */ ("above-h1"),
      file,
      line: lineAt(source, at),
      message: "text above the page's h1; a page opens with its h1",
      snippet: text.length > 140 ? `${text.slice(0, 137)}...` : text,
      ...(slot ? { slot } : {}),
    }
  })
}

/**
 * @param {string} file
 * @param {string} source
 * @param {Node} root
 * @returns {import("../types.js").Finding[]}
 */
function labelsHtml(file, source, root) {
  /** @type {import("../types.js").Finding[]} */
  const found = []
  /** @param {Node} node */
  const visit = (node) => {
    for (const child of node.children ?? []) {
      if (child.type !== "tag") continue
      if (allows(child, "labels")) continue
      const classes = child.attribs?.class
      if (classes && isLabel(classes)) {
        const slot = slotOf(child)
        found.push({
          rule: "labels",
          file,
          line: lineAt(source, child.startIndex ?? 0),
          message: labelMessage,
          snippet: snippetOf(classes),
          ...(slot ? { slot } : {}),
        })
      }
      visit(child)
    }
  }
  visit(root)
  return found
}

/**
 * @param {string} file
 * @param {string} source
 * @param {ReadonlySet<string>} rules
 */
export function checkPage(file, source, rules) {
  const root = /** @type {Node} */ (/** @type {unknown} */ (parseDocument(source, { withStartIndices: true })))
  return [
    ...(rules.has("above-h1") ? aboveH1(file, source, root) : []),
    ...(rules.has("labels") ? labelsHtml(file, source, root) : []),
  ]
}
