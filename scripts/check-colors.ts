// Custom components and pages use theme colors only. Fails on Tailwind palette classes, arbitrary colors,
// black/white utilities and hex literals. Stock libraries are exempt; theme.css is core's.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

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
const exempt = (file: string): boolean =>
  file.startsWith(join(root, "packages/brand-astro/src/starwind")) ||
  (file.startsWith(join(root, "packages/brand-svelte/src/lib/ui")) &&
    !file.startsWith(join(root, "packages/brand-svelte/src/lib/ui/combobox")))
const property = "(?:bg|text|border(?:-[xytrbls])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|shadow|accent|caret|placeholder)"
const tailwindHues = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"
const rules: [RegExp, string][] = [
  [new RegExp(`\\b${property}-(?:${tailwindHues})-\\d{2,3}\\b`), "Tailwind's numbered palette; use a theme color (text-green, bg-muted …)"],
  [new RegExp(`\\b${property}-\\[(?:#|rgb|hsl|oklch|oklab|lab|lch|color-mix)`), "a color typed in by hand; use a theme color"],
  [new RegExp(`\\b${property}-(?:black|white)\\b`), "black or white; use foreground / background"],
  [/(?<!href=)["'`\s(:]#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b(?![\w-])/, "a hex color; use a theme color"],
]

function* files(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else if (/\.(tsx?|css|astro|svelte)$/.test(name)) yield path
  }
}

// A missing scan folder is an error, not a silent skip: the repo moved under the check.
const missing = roots.filter((root) => !existsSync(root))
if (missing.length) {
  console.error("Scan folder missing — the check no longer covers the repo:")
  for (const path of missing) console.error(`  ${path}`)
  process.exit(1)
}

const problems: string[] = []
for (const root of roots.filter((path) => !missing.includes(path))) {
  for (const file of files(root)) {
    if (exempt(file)) continue
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      for (const [pattern, why] of rules) {
        const m = line.match(pattern)
        if (m) problems.push(`${file}:${i + 1}  ${m[0].trim()}  (${why})`)
      }
    })
  }
}

// Self-test: examples must still be caught; the scan roots exclude scripts/examples.
const scan = (file: string): string[] => {
  const found: string[] = []
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    for (const [pattern, why] of rules) {
      const m = line.match(pattern)
      if (m) found.push(`  ${file}:${i + 1}  ${m[0].trim()}  (${why})`)
    }
  })
  return found
}
const passing = ["scripts/examples/colors-passing.astro", "scripts/examples/colors-passing.svelte"].map((file) => scan(join(root, file)))
const failing = ["scripts/examples/colors-failing.astro", "scripts/examples/colors-failing.svelte"].flatMap((file) => scan(join(root, file)))
if (passing.flat().length) problems.push(...passing.flat())
for (const [file, found] of [["scripts/examples/colors-failing.astro", failing.filter((f) => f.includes("colors-failing.astro"))], ["scripts/examples/colors-failing.svelte", failing.filter((f) => f.includes("colors-failing.svelte"))]]) {
  if (!found.length) {
    console.error(`${file} no longer trips the check.`)
    process.exit(1)
  }
}

if (problems.length) {
  console.error("Colors that don't come from the theme:")
  for (const p of problems) console.error("  " + p)
  process.exit(1)
}
console.log(`Every color comes from the theme. (self-test: ${failing.length} example violation${failing.length === 1 ? "" : "s"} caught)`)
