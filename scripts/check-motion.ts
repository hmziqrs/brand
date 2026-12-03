// Brand rule: nothing moves when you hover, press or focus it. Only colors change.
// Fails on translate/scale/rotate under hover, active or focus variants, in utilities or CSS `transform` rules.
// Scans .tsx, .css, .astro and .svelte, stock Starwind and shadcn-svelte included (node_modules is never scanned).
// The rule lives in @hmziq/brand-check (packages/brand-check/src/rules/motion.js); this runs it on the kit.
import { existsSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { checkSource, type Finding } from "../packages/brand-check/index.js"

const root = fileURLToPath(new URL("..", import.meta.url))
const roots = [
  "packages/brand-core",
  "packages/brand-astro/src",
  "boilerplates/astro-app/src",
  "packages/brand-svelte/src/lib",
  "boilerplates/svelte-app/src",
  "apps/site/src",
].map((path) => join(root, path))

// A missing scan folder is an error, not a silent skip: the repo moved under the check.
const missing = roots.filter((path) => !existsSync(path))
if (missing.length) {
  console.error("Scan folder missing — the check no longer covers the repo:")
  for (const path of missing) console.error(`  ${path}`)
  process.exit(1)
}

const line = (f: Finding): string => `  ${f.file}:${f.line}  ${f.snippet}`
const problems = (await checkSource(roots, { rules: ["motion"], cwd: root })).map(line)

// Self-test: the example files must still be caught; the scan roots exclude scripts/examples.
const examples = (names: string[]) => checkSource(names.map((name) => join(root, "scripts/examples", name)), { rules: ["motion"] })
const passing = await examples(["motion-passing.astro", "motion-passing.svelte"])
const failing = await examples(["motion-failing.astro", "motion-failing.svelte"])
problems.push(...passing.map(line))
for (const name of ["motion-failing.astro", "motion-failing.svelte"]) {
  if (!failing.some((f) => f.file.endsWith(name))) {
    console.error(`scripts/examples/${name} no longer trips the check.`)
    process.exit(1)
  }
}

if (problems.length) {
  console.error("Things move on hover/press/focus. The brand rule is color-only feedback:")
  for (const p of problems) console.error("  " + p)
  process.exit(1)
}
console.log(`No movement on hover, press or focus. (self-test: ${failing.length} example violation${failing.length === 1 ? "" : "s"} caught)`)
