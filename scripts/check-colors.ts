// Custom components and pages use theme colors only. Fails on Tailwind palette classes, arbitrary colors,
// black/white utilities and hex literals. Stock libraries are exempt; theme.css is core's.
// The rule lives in @hmziq/brand-check (packages/brand-check/src/rules/colors.js); this runs it on the kit.
import { existsSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { checkSource, type Finding } from "../packages/brand-check/index.js"

const root = fileURLToPath(new URL("..", import.meta.url))
const roots = [
  "packages/brand-core/src",
  "packages/brand-astro/src",
  "boilerplates/astro-app/src",
  "packages/brand-svelte/src/lib",
  "boilerplates/svelte-app/src",
  "apps/site/src",
].map((path) => join(root, path))
// The Svelte kit's ui/combobox is this repo's own code (shadcn-svelte ships none), so it is scanned.
// own-page draws other sites in their own colors.
const exempt = [
  "packages/brand-astro/src/starwind/**",
  "packages/brand-svelte/src/lib/ui/**",
  "!packages/brand-svelte/src/lib/ui/combobox/**",
  "apps/site/src/components/own-page.astro",
]

// A missing scan folder is an error, not a silent skip: the repo moved under the check.
const missing = roots.filter((path) => !existsSync(path))
if (missing.length) {
  console.error("Scan folder missing — the check no longer covers the repo:")
  for (const path of missing) console.error(`  ${path}`)
  process.exit(1)
}

const line = (f: Finding): string => `${f.file}:${f.line}  ${f.snippet}  (${f.message})`
const problems = (await checkSource(roots, { rules: ["colors"], exempt, cwd: root })).map(line)

// Self-test: examples must still be caught; the scan roots exclude scripts/examples.
const examples = (names: string[]) => checkSource(names.map((name) => join(root, "scripts/examples", name)), { rules: ["colors"] })
const passing = await examples(["colors-passing.astro", "colors-passing.svelte"])
const failing = await examples(["colors-failing.astro", "colors-failing.svelte"])
problems.push(...passing.map(line))
for (const name of ["colors-failing.astro", "colors-failing.svelte"]) {
  if (!failing.some((f) => f.file.endsWith(name))) {
    console.error(`scripts/examples/${name} no longer trips the check.`)
    process.exit(1)
  }
}

if (problems.length) {
  console.error("Colors that don't come from the theme:")
  for (const p of problems) console.error("  " + p)
  process.exit(1)
}
console.log(`Every color comes from the theme. (self-test: ${failing.length} example violation${failing.length === 1 ? "" : "s"} caught)`)
