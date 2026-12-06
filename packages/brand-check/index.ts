import { readFile } from "node:fs/promises"
import { changedSince, collect, commentExtensions, exemption, isBin, sourceAt, sourceExtensions } from "./src/files.ts"
import { classes, harvest, loadTailwind, type Tailwind } from "./src/rules/classes.ts"
import { colors } from "./src/rules/colors.ts"
import { comments } from "./src/rules/comments.ts"
import { checkPage } from "./src/rules/html.ts"
import { labels } from "./src/rules/labels.ts"
import { motion } from "./src/rules/motion.ts"
import { scale, scaleNames } from "./src/rules/scale.ts"
import { suppressions } from "./src/rules/suppressions.ts"
import type { Finding, HtmlOptions, HtmlRule, Rule, SourceOptions, SourceRule } from "./src/types.ts"

export type { Finding, HtmlOptions, HtmlRule, Rule, SourceOptions, SourceRule }

export const sourceRules: readonly SourceRule[] = ["colors", "motion", "labels", "scale", "scale-names", "classes", "comments", "suppressions"]
export const optInRules: readonly SourceRule[] = ["comments", "suppressions"]
export const htmlRules: readonly HtmlRule[] = ["above-h1", "labels"]
export const allRules = ["colors", "motion", "labels", "scale", "scale-names", "classes", "comments", "suppressions", "above-h1"] as const

const scanners = { colors, motion, labels, scale, "scale-names": scaleNames }
const gates = { comments, suppressions }

async function checkGates(roots: readonly string[], rules: readonly (keyof typeof gates)[], options: SourceOptions, cwd: string): Promise<Finding[]> {
  if (!rules.length) return []
  const exempt = exemption(options.exempt, cwd)
  const changed = options.since ? changedSince(options.since, cwd) : null
  const findings: Finding[] = []
  const accept = (file: string) => commentExtensions.test(file)
  for (const file of (await collect(roots, accept, cwd)).filter(accept)) {
    if (exempt(file) || (changed && !changed.has(file))) continue
    const source = await readFile(file, "utf8")
    const context = { previous: options.since ? sourceAt(options.since, file) : undefined, bin: source.startsWith("#!") && isBin(file) }
    for (const rule of rules) findings.push(...gates[rule](file, source, context))
  }
  return findings
}

export async function checkSource(roots: readonly string[], options: SourceOptions = {}): Promise<Finding[]> {
  const cwd = options.cwd ?? process.cwd()
  const requested = options.rules ?? sourceRules.filter((rule) => !optInRules.includes(rule) && (rule !== "classes" || options.stylesheet))
  const gated = await checkGates(roots, requested.filter((rule) => rule in gates).map((rule) => rule as keyof typeof gates), options, cwd)
  const brand = requested.filter((rule) => !(rule in gates))
  return brand.length ? [...(await checkBrand(roots, brand, options, cwd)), ...gated] : gated
}

async function checkBrand(roots: readonly string[], requested: readonly Rule[], options: SourceOptions, cwd: string): Promise<Finding[]> {
  const rules = requested.filter((rule) => rule in scanners)
  const exempt = exemption(options.exempt, cwd)
  const files = await collect(roots, (file) => sourceExtensions.test(file), cwd)
  let tailwind: Tailwind | null = null
  const declared = { defined: new Set<string>(), vars: new Set<string>() }
  if (requested.includes("classes")) {
    if (!options.stylesheet) throw new Error("The classes rule needs options.stylesheet, the site's Tailwind entry stylesheet")
    tailwind = await loadTailwind(options.stylesheet, cwd)
    const sources = [...files, ...(options.defines?.length ? await collect(options.defines, (file) => sourceExtensions.test(file), cwd) : [])]
    for (const file of sources) harvest(file, await readFile(file, "utf8"), declared.defined, declared.vars)
  }
  const findings: Finding[] = []
  for (const file of files) {
    if (exempt(file)) continue
    const source = await readFile(file, "utf8")
    const found = rules.flatMap((rule) => scanners[rule as keyof typeof scanners](file, source))
    if (tailwind) found.push(...classes(file, source, tailwind, declared))
    findings.push(...found)
  }
  return findings
}

export async function checkHtml(dir: string, options: HtmlOptions = {}): Promise<Finding[]> {
  const cwd = options.cwd ?? process.cwd()
  const rules = new Set((options.rules ?? htmlRules).filter((rule) => htmlRules.includes(rule as HtmlRule)))
  const exempt = exemption(options.exempt, cwd)
  const files = await collect([dir], (file) => file.endsWith(".html"), cwd)
  const findings: Finding[] = []
  for (const file of files) {
    if (exempt(file)) continue
    findings.push(...checkPage(file, await readFile(file, "utf8"), rules))
  }
  return findings
}

export { isLabel } from "./src/rules/labels.ts"
