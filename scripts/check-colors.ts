import { existsSync } from "node:fs"
import { join } from "node:path"
import { checkSource, type Finding } from "../packages/brand-check/index.ts"
import { exempt, root, roots as scopes } from "./brand-scopes.ts"

const roots = scopes.kit.map((path) => join(root, path))

const missing = roots.filter((path) => !existsSync(path))
if (missing.length) {
  console.error("Scan folder missing — the check no longer covers the repo:")
  for (const path of missing) console.error(`  ${path}`)
  process.exit(1)
}

const line = (f: Finding): string => `${f.file}:${f.line}  ${f.snippet}  (${f.message})`
const problems = (await checkSource(roots, { rules: ["colors"], exempt: exempt.colors, cwd: root })).map(line)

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
