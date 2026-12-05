const attribute = /\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
const literal = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g
const apply = /@apply\s+([^;}]+)/g

/** @param {string} text */
const blankInterpolation = (text) => text.replace(/\$\{[^}]*\}/g, (m) => " ".repeat(m.length))

/** @param {string} text */
const blank = (text) => text.replace(/[^\n]/g, " ")

/**
 * The source with comments replaced by spaces, so offsets and line numbers stay put.
 * CSS keeps `//`, which is not a comment there.
 * @param {string} source
 * @param {boolean} css
 */
export function blankComments(source, css) {
  let out = source.replace(/<!--[\s\S]*?-->/g, blank).replace(/\/\*[\s\S]*?\*\//g, blank)
  if (!css) out = out.replace(/(^|[^:\w"'`\\/])(\/\/[^\n]*)/gm, (_, before, comment) => before + blank(comment))
  return out
}

/**
 * From the opening bracket at `open`, the index after its matching close and every string literal inside, with its offset.
 * @param {string} source
 * @param {number} open
 * @returns {{ end: number; strings: { at: number; text: string }[] }}
 */
function balanced(source, open) {
  const pairs = /** @type {Record<string, string>} */ ({ "{": "}", "(": ")", "[": "]" })
  const stack = [pairs[source[open]]]
  /** @type {{ at: number; text: string }[]} */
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
      strings.push({ at: i + 1, text: source.slice(i + 1, j) })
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
 * @typedef {object} ClassList
 * @property {number} at offset of the attribute, call, literal or `@apply` the list comes from
 * @property {string} text every class in the list, `${…}` blanked
 * @property {"attribute" | "group" | "literal" | "apply"} kind `literal` is any other string, which may not be classes at all
 * @property {{ at: number; text: string }[]} parts the list's strings with their own offsets
 */

/**
 * Every class list in a source file: `class`/`className` attributes, `class={…}`, `class:list={…}` and class helper calls,
 * `@apply`, and every other string literal outside those.
 * @param {string} source
 * @param {{ calls?: readonly string[] }} [options] helper names, default cn, clsx, cx, twMerge, twJoin
 * @returns {ClassList[]}
 */
export function classLists(source, options = {}) {
  const calls = options.calls ?? ["cn", "clsx", "cx", "twMerge", "twJoin"]
  const group = new RegExp(`\\b(?:class|className|class:list)\\s*=\\s*\\{|\\b(?:${calls.join("|")})\\s*\\(`, "g")
  /** @type {ClassList[]} */
  const lists = []
  /** @type {[number, number][]} */
  const covered = []
  const inside = (/** @type {number} */ at) => covered.some(([s, e]) => at >= s && at < e)

  for (const m of source.matchAll(attribute)) {
    const at = m.index ?? 0
    covered.push([at, at + m[0].length])
    const text = m[1] ?? m[2] ?? ""
    lists.push({ at, text, kind: "attribute", parts: [{ at: at + m[0].length - 1 - text.length, text }] })
  }
  for (const m of source.matchAll(group)) {
    const at = m.index ?? 0
    if (inside(at)) continue
    const { end, strings } = balanced(source, at + m[0].length - 1)
    covered.push([at, end])
    const parts = strings.map((s) => ({ at: s.at, text: blankInterpolation(s.text) }))
    lists.push({ at, text: parts.map((p) => p.text).join(" "), kind: "group", parts })
  }
  for (const m of source.matchAll(literal)) {
    const at = m.index ?? 0
    if (inside(at)) continue
    const text = blankInterpolation(m[1] ?? m[2] ?? m[3] ?? "")
    lists.push({ at, text, kind: "literal", parts: [{ at: at + 1, text }] })
  }
  for (const m of source.matchAll(apply)) {
    const at = m.index ?? 0
    lists.push({ at, text: m[1], kind: "apply", parts: [{ at: at + m[0].length - m[1].length, text: m[1] }] })
  }
  return lists
}
