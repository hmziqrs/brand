// @hmziq/brand-check: the hmziq brand rules as a library. See index.d.ts for the API.
import { readFile } from "node:fs/promises"
import { collect, exemption, ignoredLines, isIgnored, sourceExtensions } from "./src/files.js"
import { classes, harvest, loadTailwind } from "./src/rules/classes.js"
import { colors } from "./src/rules/colors.js"
import { checkPage } from "./src/rules/html.js"
import { labels } from "./src/rules/labels.js"
import { motion } from "./src/rules/motion.js"
import { scale, scaleNames } from "./src/rules/scale.js"

/** @typedef {import("./src/types.js").Finding} Finding */
/** @typedef {import("./src/types.js").SourceRule} SourceRule */
/** @typedef {import("./src/types.js").HtmlRule} HtmlRule */

/** @type {readonly SourceRule[]} */
export const sourceRules = ["colors", "motion", "labels", "scale", "scale-names", "classes"]
/** @type {readonly HtmlRule[]} */
export const htmlRules = ["above-h1", "labels"]
export const allRules = /** @type {const} */ (["colors", "motion", "labels", "scale", "scale-names", "classes", "above-h1"])

const scanners = { colors, motion, labels, scale, "scale-names": scaleNames }

/**
 * @param {readonly string[]} roots
 * @param {import("./src/types.js").SourceOptions} [options]
 * @returns {Promise<Finding[]>}
 */
export async function checkSource(roots, options = {}) {
  const cwd = options.cwd ?? process.cwd()
  const requested = options.rules ?? sourceRules.filter((rule) => rule !== "classes" || options.stylesheet)
  const rules = requested.filter((rule) => rule in scanners)
  const exempt = exemption(options.exempt, cwd)
  const files = await collect(roots, (file) => sourceExtensions.test(file), cwd)
  let tailwind = null
  const declared = { defined: new Set(), vars: new Set() }
  if (requested.includes("classes")) {
    if (!options.stylesheet) throw new Error("The classes rule needs options.stylesheet, the site's Tailwind entry stylesheet")
    tailwind = await loadTailwind(options.stylesheet, cwd)
    const sources = [...files, ...(options.defines?.length ? await collect(options.defines, (file) => sourceExtensions.test(file), cwd) : [])]
    for (const file of sources) harvest(file, await readFile(file, "utf8"), declared.defined, declared.vars)
  }
  /** @type {Finding[]} */
  const findings = []
  for (const file of files) {
    if (exempt(file)) continue
    const source = await readFile(file, "utf8")
    const ignored = ignoredLines(source)
    const found = rules.flatMap((rule) => scanners[/** @type {keyof typeof scanners} */ (rule)](file, source))
    if (tailwind) found.push(...classes(file, source, tailwind, declared))
    for (const finding of found) if (!isIgnored(ignored, finding.rule, finding.line)) findings.push(finding)
  }
  return findings
}

/**
 * @param {string} dir a folder of built pages, or one .html file
 * @param {import("./src/types.js").HtmlOptions} [options]
 * @returns {Promise<Finding[]>}
 */
export async function checkHtml(dir, options = {}) {
  const cwd = options.cwd ?? process.cwd()
  const rules = new Set((options.rules ?? htmlRules).filter((rule) => htmlRules.includes(/** @type {HtmlRule} */ (rule))))
  const exempt = exemption(options.exempt, cwd)
  const files = await collect([dir], (file) => file.endsWith(".html"), cwd)
  /** @type {Finding[]} */
  const findings = []
  for (const file of files) {
    if (exempt(file)) continue
    findings.push(...checkPage(file, await readFile(file, "utf8"), rules))
  }
  return findings
}

export { isLabel } from "./src/rules/labels.js"
