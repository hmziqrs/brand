// File walking, exemptions and inline ignores shared by the source and HTML checks.
import { readdir, stat } from "node:fs/promises"
import { isAbsolute, join, relative, resolve, sep } from "node:path"
import picomatch from "picomatch"

/** Source files the source rules read. */
export const sourceExtensions = /\.(tsx?|css|astro|svelte)$/

/**
 * Every file under each root that passes `accept`. A root may be a file, which is then taken as is.
 * `node_modules` and dot folders are skipped. Missing roots reject with `code: "ENOENT"` and the list on `missing`.
 * @param {readonly string[]} roots
 * @param {(file: string) => boolean} accept
 * @param {string} cwd
 * @returns {Promise<string[]>}
 */
export async function collect(roots, accept, cwd) {
  const absolute = roots.map((root) => resolve(cwd, root))
  const missing = []
  const found = []
  for (const root of absolute) {
    const info = await stat(root).catch(() => null)
    if (!info) missing.push(root)
    else if (info.isFile()) found.push(root)
    else await walk(root, accept, found)
  }
  if (missing.length) {
    const error = /** @type {Error & { code: string; missing: string[] }} */ (
      new Error(`Scan root missing: ${missing.join(", ")}`)
    )
    error.code = "ENOENT"
    error.missing = missing
    throw error
  }
  return found
}

/**
 * @param {string} dir
 * @param {(file: string) => boolean} accept
 * @param {string[]} out
 */
async function walk(dir, accept, out) {
  const entries = await readdir(dir, { withFileTypes: true })
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue
    const path = join(dir, entry.name)
    let directory = entry.isDirectory()
    if (entry.isSymbolicLink()) directory = (await stat(path).catch(() => null))?.isDirectory() ?? false
    if (directory) await walk(path, accept, out)
    else if (accept(path)) out.push(path)
  }
}

/**
 * Builds the exemption test. Globs are matched against the path relative to `cwd` (and the absolute path),
 * in order, gitignore style: a later `!glob` takes a file back in.
 * @param {readonly string[] | ((file: string) => boolean) | undefined} exempt
 * @param {string} cwd
 * @returns {(file: string) => boolean}
 */
export function exemption(exempt, cwd) {
  if (!exempt) return () => false
  if (typeof exempt === "function") return exempt
  const tests = exempt.map((glob) => {
    const negated = glob.startsWith("!")
    const pattern = negated ? glob.slice(1) : glob
    return { negated, match: picomatch(pattern, { dot: true }) }
  })
  return (file) => {
    const rel = toPosix(isAbsolute(file) ? relative(cwd, file) : file)
    const abs = toPosix(resolve(cwd, file))
    let out = false
    for (const { negated, match } of tests) if (match(rel) || match(abs)) out = !negated
    return out
  }
}

/** @param {string} path */
export const toPosix = (path) => (sep === "/" ? path : path.split(sep).join("/"))

const ignoreMarker = /brand-check-ignore-next-line\b([^\n]*)/

/**
 * Lines (1-based) whose findings are dropped, from `brand-check-ignore-next-line <rule>` comments.
 * No rule name ignores every rule on the next line.
 * @param {string} source
 * @returns {Map<number, Set<string> | null>}
 */
export function ignoredLines(source) {
  /** @type {Map<number, Set<string> | null>} */
  const ignored = new Map()
  if (!source.includes("brand-check-ignore-next-line")) return ignored
  source.split("\n").forEach((line, i) => {
    const m = line.match(ignoreMarker)
    if (!m) return
    const names = m[1]
      .replace(/(\*\/|-->|\}).*$/, "")
      .split(/[\s,]+/)
      .filter((name) => /^[a-z][a-z0-9-]*$/.test(name))
    ignored.set(i + 2, names.length ? new Set(names) : null)
  })
  return ignored
}

/**
 * @param {Map<number, Set<string> | null>} ignored
 * @param {string} rule
 * @param {number | undefined} line
 */
export const isIgnored = (ignored, rule, line) => {
  if (line === undefined || !ignored.has(line)) return false
  const names = ignored.get(line)
  return names === null || names === undefined || names.has(rule)
}

/**
 * 1-based line of a character offset.
 * @param {string} source
 * @param {number} index
 */
export function lineAt(source, index) {
  let line = 1
  for (let i = 0; i < index && i < source.length; i++) if (source.charCodeAt(i) === 10) line++
  return line
}
