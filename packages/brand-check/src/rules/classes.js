import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { blankComments, classLists } from "../classes.js"
import { lineAt } from "../files.js"

export const message = "Tailwind generates nothing for this class: the utility or its value is not in the theme"
const varMessage = "this custom property is declared nowhere: not a theme token, not set in any stylesheet, style or script"

/**
 * @typedef {object} Tailwind
 * @property {(candidate: string) => boolean} known Tailwind generates CSS for the candidate
 * @property {(candidate: string) => boolean} utility the candidate names one of Tailwind's utilities, valid value or not
 * @property {Set<string>} defined classes the stylesheet defines
 * @property {Set<string>} vars custom properties the stylesheet and its theme declare
 */

/** @param {string} from */
function resolveNode(from) {
  const require = createRequire(from)
  for (const host of [null, "@tailwindcss/vite", "@tailwindcss/postcss", "@tailwindcss/cli"]) {
    try {
      return (host ? createRequire(require.resolve(host)) : require).resolve("@tailwindcss/node")
    } catch {}
  }
  throw new Error(`The classes rule needs Tailwind v4 (@tailwindcss/node, or @tailwindcss/vite) installed where ${from} can resolve it`)
}

const selector = /\.(-?[_a-zA-Z][\w-]*)/g
const styleBlock = /<style\b[^>]*>([\s\S]*?)<\/style>/g
const quotedSelector = /["'`][^"'`\n]*?\.(-?[_a-zA-Z][\w-]*)/g
const classListCall = /classList\.(?:add|remove|toggle|replace|contains)\(([^)]*)\)/g
const declaredVar = /(?:--([\w-]+)["'`]?\s*:|setProperty\(\s*["'`]--([\w-]+)|style:--([\w-]+))/g
const runtimeVar = /^(?:(?:tw|bits|radix|reka|embla|starwind|anchor|available)-|transform-origin$)/

/**
 * Classes a file defines or looks up (CSS selectors in .css and <style>, selectors in strings, classList calls)
 * and the custom properties it sets.
 * @param {string} file
 * @param {string} source
 * @param {Set<string>} into
 * @param {Set<string>} vars
 */
export function harvest(file, source, into, vars) {
  for (const m of source.matchAll(declaredVar)) vars.add(m[1] ?? m[2] ?? m[3])
  const css = file.endsWith(".css") ? source : [...source.matchAll(styleBlock)].map((m) => m[1]).join("\n")
  for (const m of blankComments(css, true).matchAll(selector)) into.add(m[1])
  if (file.endsWith(".css")) return
  for (const m of source.matchAll(quotedSelector)) into.add(m[1])
  for (const m of source.matchAll(classListCall)) for (const q of m[1].matchAll(/["'`]([\w-]+)["'`]/g)) into.add(q[1])
}

/**
 * Loads the Tailwind design system of one stylesheet (or several, imported in order) the way the site builds it.
 * @param {string | readonly string[]} stylesheet
 * @param {string} cwd
 * @returns {Promise<Tailwind>}
 */
export async function loadTailwind(stylesheet, cwd) {
  const sheets = (typeof stylesheet === "string" ? [stylesheet] : [...stylesheet]).map((s) => resolve(cwd, s))
  if (!sheets.length) throw new Error("The classes rule needs a stylesheet")
  const node = await import(pathToFileURL(resolveNode(sheets[0])).href)
  const css = sheets.map((s) => `@import ${JSON.stringify(s)};`).join("\n")
  const base = dirname(sheets[0])
  const design = await node.__unstable__loadDesignSystem(css, { base })
  const compiled = await node.compile(css, { base, onDependency: () => {} })
  /** @type {Set<string>} */
  const defined = new Set()
  /** @type {Set<string>} */
  const vars = new Set()
  for (const [key] of design.theme.entries()) vars.add(key.slice(2))
  harvest("built.css", compiled.build([]), defined, vars)
  for (const sheet of sheets) harvest(sheet, await readFile(sheet, "utf8"), defined, vars)
  const memo = (/** @type {(candidate: string) => boolean} */ test) => {
    /** @type {Map<string, boolean>} */
    const cache = new Map()
    return (/** @type {string} */ candidate) => {
      let ok = cache.get(candidate)
      if (ok === undefined) {
        try {
          ok = test(candidate)
        } catch {
          ok = false
        }
        cache.set(candidate, ok)
      }
      return ok
    }
  }
  const known = memo((candidate) => design.candidatesToCss([candidate])[0] != null)
  const utility = memo((candidate) => [...design.parseCandidate(candidate)].length > 0)
  return { known, utility, defined, vars }
}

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
 * A string that is an object key, a compared value or a case label, not a class list.
 * @param {string} source
 * @param {number} at offset of the string's first character
 * @param {number} length
 */
const notClasses = (source, at, length) =>
  /(?:[!=]==?|\bcase|\bin)\s*$/.test(source.slice(Math.max(0, at - 12), at - 1)) ||
  /^\s*(?:[!=]==?|:(?!:)|\bin\b)/.test(source.slice(at + length + 1, at + length + 8))

/**
 * Splits an attribute's text around its `{…}` expressions; strings inside them become their own parts.
 * @param {{ at: number; text: string }} part
 * @param {string} source
 */
function attributeParts(part, source) {
  /** @type {{ at: number; text: string }[]} */
  const out = []
  let text = ""
  let depth = 0
  let start = 0
  for (let i = 0; i < part.text.length; i++) {
    const c = part.text[i]
    if (c === "{") {
      if (depth++ === 0) start = i
      text += " "
    } else if (c === "}" && depth > 0) {
      if (--depth === 0) {
        const expression = part.text.slice(start, i + 1)
        for (const q of expression.matchAll(/'([^'\n]*)'|`([^`]*)`|"([^"\n]*)"/g)) {
          const inner = q[1] ?? q[2] ?? q[3] ?? ""
          const at = part.at + start + (q.index ?? 0) + 1
          if (!notClasses(source, at, inner.length)) out.push({ at, text: inner.replace(/\$\{[^}]*\}/g, (m) => " ".repeat(m.length)) })
        }
      }
      text += " "
    } else text += depth ? " " : c
  }
  out.push({ at: part.at, text })
  return out
}

const classLike = /^[!-]?[a-z0-9@[\]()&>*:_/.%#,=+'"~|-]+$/

/**
 * A class whose utility is one of Tailwind's but which, with its value or variants, generates nothing;
 * and a custom property a class reads that nothing declares.
 * @param {string} file
 * @param {string} source
 * @param {Tailwind} tailwind
 * @param {{ defined: Set<string>; vars: Set<string> }} declared what the scanned code itself defines and sets
 * @returns {import("../types.js").Finding[]}
 */
export function classes(file, source, tailwind, declared) {
  const text = blankComments(source, file.endsWith(".css"))
  /** @type {import("../types.js").Finding[]} */
  const found = []
  const custom = (/** @type {string} */ u) => declared.defined.has(u) || tailwind.defined.has(u) || /^(?:group|peer)(?:\/[\w-]+)?$/.test(u)
  const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const variantName = (/** @type {string} */ token) => new RegExp(`(?:["'\`]|[\\s{,])${escape(token)}["'\`]?\\s*:`).test(text)
  const undeclared = (/** @type {string} */ token) =>
    [...token.matchAll(/(?:var\(|\()--([\w-]+)/g)].map((m) => m[1]).filter((name) => !runtimeVar.test(name) && !declared.vars.has(name) && !tailwind.vars.has(name))
  for (const list of classLists(text, { calls: ["cn", "clsx", "cx", "twMerge", "twJoin", "tv"] })) {
    let parts = list.parts
    if (list.kind === "attribute") parts = parts.flatMap((p) => (p.text.includes("{") ? attributeParts(p, text) : [p]))
    else if (list.kind !== "apply") parts = parts.filter((p) => !notClasses(text, p.at, p.text.length))
    for (const part of parts) {
      const tokens = [...part.text.matchAll(/\S+/g)].filter((m) => {
        const start = part.at + (m.index ?? 0)
        const end = start + m[0].length
        return !/[-:/[(]$/.test(m[0]) && !/[{}'"`$\\]/.test(m[0]) && text[end] !== "$" && text[end] !== "{" && text[start - 1] !== "}"
      })
      if (!tokens.length) continue
      if (list.kind === "literal") {
        if (tokens.length < 2 || !tokens.every((m) => classLike.test(m[0].replace(/\[[^\]]*\]/g, "[]")))) continue
        if (!tokens.some((m) => tailwind.known(m[0]))) continue
      }
      for (const m of tokens) {
        const token = m[0]
        const line = lineAt(source, part.at + (m.index ?? 0))
        const u = utilityOf(token)
        if (custom(u)) continue
        if (tailwind.known(token)) {
          for (const name of undeclared(token)) found.push({ rule: "classes", file, line, message: varMessage, snippet: `${token} (--${name})` })
          continue
        }
        if (!tailwind.utility(u) && !tailwind.known(u)) continue
        if (list.kind === "group" && tokens.length === 1 && variantName(token)) continue
        found.push({ rule: "classes", file, line, message, snippet: token })
      }
    }
  }
  return found.sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
}
