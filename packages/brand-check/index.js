// @hmziq/brand-check: the hmziq brand rules as a library. See index.d.ts for the API.
import { readFile } from "node:fs/promises"
import { collect, exemption, ignoredLines, isIgnored, sourceExtensions } from "./src/files.js"
import { colors } from "./src/rules/colors.js"
import { checkPage } from "./src/rules/html.js"
import { labels } from "./src/rules/labels.js"
import { motion } from "./src/rules/motion.js"
import { scale } from "./src/rules/scale.js"

/** @typedef {import("./src/types.js").Finding} Finding */
/** @typedef {import("./src/types.js").SourceRule} SourceRule */
/** @typedef {import("./src/types.js").HtmlRule} HtmlRule */

/** @type {readonly SourceRule[]} */
export const sourceRules = ["colors", "motion", "labels", "scale"]
/** @type {readonly HtmlRule[]} */
export const htmlRules = ["above-h1", "labels"]
export const allRules = /** @type {const} */ (["colors", "motion", "labels", "scale", "above-h1"])

const scanners = { colors, motion, labels, scale }

/**
 * @param {readonly string[]} roots
 * @param {import("./src/types.js").SourceOptions} [options]
 * @returns {Promise<Finding[]>}
 */
export async function checkSource(roots, options = {}) {
  const cwd = options.cwd ?? process.cwd()
  const rules = (options.rules ?? sourceRules).filter((rule) => rule in scanners)
  const exempt = exemption(options.exempt, cwd)
  const files = await collect(roots, (file) => sourceExtensions.test(file), cwd)
  /** @type {Finding[]} */
  const findings = []
  for (const file of files) {
    if (exempt(file)) continue
    const source = await readFile(file, "utf8")
    const ignored = ignoredLines(source)
    for (const rule of rules) {
      for (const finding of scanners[/** @type {SourceRule} */ (rule)](file, source)) {
        if (!isIgnored(ignored, finding.rule, finding.line)) findings.push(finding)
      }
    }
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
