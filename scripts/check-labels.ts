import { existsSync } from "node:fs"
import { join, relative } from "node:path"
import { checkHtml, checkSource, type Finding } from "../packages/brand-check/index.ts"
import { exempt, root, roots as scopes } from "./brand-scopes.ts"

const strict = !(process.argv.includes("--warn") || process.env.BRAND_LABELS_WARN === "1")
const roots = scopes.kit.map((path) => join(root, path))

const missing = roots.filter((path) => !existsSync(path))
if (missing.length) {
  console.error("Scan folder missing — the check no longer covers the repo:")
  for (const path of missing) console.error(`  ${path}`)
  process.exit(1)
}

const line = (f: Finding): string => `${relative(root, f.file)}:${f.line}  ${f.snippet}`
const findings = await checkSource(roots, { rules: ["labels"], exempt: exempt.labels, cwd: root })

const example = (name: string) => join(root, "scripts/examples", name)
const selfTest: [string, Finding[], boolean][] = []
for (const name of ["labels-failing.astro", "labels-failing.svelte", "labels-passing.astro", "labels-passing.svelte"]) {
  selfTest.push([name, await checkSource([example(name)], { rules: ["labels"] }), name.includes("failing")])
}
for (const name of ["labels-failing.html", "labels-passing.html"]) {
  selfTest.push([name, await checkHtml(example(name), { rules: ["labels"] }), name.includes("failing")])
}
for (const name of ["above-h1-failing.html", "above-h1-passing.html"]) {
  selfTest.push([name, await checkHtml(example(name), { rules: ["above-h1"] }), name.includes("failing")])
}
let caught = 0
for (const [name, found, failing] of selfTest) {
  if (failing && !found.length) {
    console.error(`scripts/examples/${name} no longer trips the check.`)
    process.exit(1)
  }
  if (!failing && found.length) {
    console.error(`scripts/examples/${name} should pass but trips the check:`)
    for (const f of found) console.error("  " + line(f))
    process.exit(1)
  }
  caught += failing ? found.length : 0
}

const tested = `(self-test: ${caught} example violation${caught === 1 ? "" : "s"} caught)`
if (!findings.length) {
  console.log(`No mono or spaced-out uppercase labels. ${tested}`)
  process.exit(0)
}

const byFile = new Map<string, Finding[]>()
for (const f of findings) byFile.set(relative(root, f.file), [...(byFile.get(relative(root, f.file)) ?? []), f])
const say = strict ? console.error : console.warn
say(`Mono or spaced-out uppercase labels (use type.label, type.kicker or type.small):`)
for (const f of findings) say("  " + line(f))
say(`${findings.length} label${findings.length === 1 ? "" : "s"} in ${byFile.size} file${byFile.size === 1 ? "" : "s"}.`)
if (strict) process.exit(1)
console.log(`Labels printed as warnings (--warn). ${tested}`)
