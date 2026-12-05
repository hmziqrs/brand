// Brand rule: every class in a class list is one Tailwind generates from the kit's theme, or one a stylesheet defines.
// Tailwind v4 drops an unknown class without a word (`rounded-huge`, `shadow-soft`, `bg-brand`), so this compiles each against the design system its code is built with.
import { existsSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { checkSource, type Finding } from "../packages/brand-check/index.js"

const root = fileURLToPath(new URL("..", import.meta.url))
const astro = "boilerplates/astro-app/src/styles/app.css"
const svelte = ["packages/brand-svelte/src/lib/styles/kit.css", "packages/brand-core/theme.css"]
const scans: [string, string | string[]][] = [
  ["packages/brand-astro/src", astro],
  ["boilerplates/astro-app/src", astro],
  ["apps/site/src", "apps/site/src/styles/app.css"],
  ["packages/brand-svelte/src/lib", svelte],
  ["boilerplates/svelte-app/src", svelte],
  ["packages/brand-core/src", astro],
  ["packages/brand-core/src", svelte],
]
const defines = ["packages/brand-core", "packages/brand-astro/src", "packages/brand-svelte/src", "boilerplates/astro-app/src", "boilerplates/svelte-app/src", "apps/site/src"]

const missing = [...scans.flatMap(([path, sheet]) => [path, ...[sheet].flat()]), ...defines].filter((path) => !existsSync(join(root, path)))
if (missing.length) {
  console.error(`check-classes: missing ${[...new Set(missing)].join(", ")}`)
  process.exit(1)
}

const seen = new Set<string>()
const findings: Finding[] = []
for (const [path, stylesheet] of scans) {
  for (const f of await checkSource([join(root, path)], { rules: ["classes"], stylesheet, defines, cwd: root })) {
    const key = `${f.file}:${f.line}:${f.snippet}`
    if (!seen.has(key)) findings.push(f)
    seen.add(key)
  }
}
for (const f of findings) console.error(`${relative(root, f.file)}:${f.line ?? 0} ${f.snippet}`)
if (findings.length) {
  console.error(`check-classes: ${findings.length} class${findings.length === 1 ? "" : "es"} Tailwind generates nothing for`)
  process.exit(1)
}
console.log("check-classes: ok")
