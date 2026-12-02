// Brand rule: nothing moves when you hover, press or focus it. Only colors change.
// Fails on translate/scale/rotate under hover, active or focus variants, in utilities or CSS `transform` rules.
// Scans .tsx, .css, .astro and .svelte, stock Starwind and shadcn-svelte included.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const roots = [
  "packages/brand-core",
  "packages/brand-astro/src",
  "boilerplates/astro-app/src",
  "packages/brand-svelte/src/lib",
  "boilerplates/svelte-app/src",
  "apps/site/src",
].map((path) => join(root, path))
const interaction = /(^|-)(hover|active|focus|focus-visible|focus-within|pressed)$/
const movement = /^-?(translate|scale|rotate)-/
// Innermost `selector { body }` pairs keep @media nesting working.
const interactionPseudo = /:(hover|active|focus|focus-visible|focus-within)\b/i
const cssMovement = /transform\s*:\s*[^;}]*\b(?:translate|scale|rotate)/i

type Token = { utility: string; variants: string[] }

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
const tokens = (line: string): Token[] =>
  line
    .split(/[\s"'`{}(),]+/)
    .map((token) => token.split(":"))
    .filter((parts) => parts.length >= 2)
    .map((parts): Token => ({ utility: parts.at(-1)!, variants: parts.slice(0, -1) }))

const scan = (file: string): string[] => {
  const found: string[] = []
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    for (const { utility, variants } of tokens(line)) {
      if (movement.test(utility) && variants.some((v) => interaction.test(v))) {
        found.push(`  ${file}:${i + 1}  ${utility}`)
      }
    }
  })
  return found
}

const scanCss = (file: string): string[] => {
  const source = readFileSync(file, "utf8")
  if (/\.(tsx?|ts)$/.test(file)) return []
  const regions: [number, number][] = file.endsWith(".css")
    ? [[0, source.length]]
    : [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => [
        m.index + m[0].indexOf(m[1]),
        m.index + m[0].length,
      ])
  const found: string[] = []
  for (const [start, end] of regions) {
    const css = source.slice(start, end)
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!interactionPseudo.test(rule[1])) continue
      const move = rule[2].match(cssMovement)
      if (!move) continue
      const at = start + rule.index + rule[0].indexOf(move[0])
      found.push(`  ${file}:${source.slice(0, at).split("\n").length}  ${move[0]}`)
    }
  }
  return found
}

const check = (file: string): string[] => [...scan(file), ...scanCss(file)]

for (const root of roots.filter((path) => !missing.includes(path))) {
  for (const file of files(root)) {
    problems.push(...check(file))
  }
}

// Self-test: the example files must still be caught; the scan roots exclude scripts/examples.
const passing = ["scripts/examples/motion-passing.astro", "scripts/examples/motion-passing.svelte"].map((file) => check(join(root, file)))
const failing = ["scripts/examples/motion-failing.astro", "scripts/examples/motion-failing.svelte"].flatMap((file) => check(join(root, file)))
if (passing.flat().length) problems.push(...passing.flat())
for (const [file, found] of [["scripts/examples/motion-failing.astro", failing.filter((f) => f.includes("motion-failing.astro"))], ["scripts/examples/motion-failing.svelte", failing.filter((f) => f.includes("motion-failing.svelte"))]]) {
  if (!found.length) {
    console.error(`${file} no longer trips the check.`)
    process.exit(1)
  }
}

if (problems.length) {
  console.error("Things move on hover/press/focus. The brand rule is color-only feedback:")
  for (const p of problems) console.error("  " + p)
  process.exit(1)
}
console.log(`No movement on hover, press or focus. (self-test: ${failing.length} example violation${failing.length === 1 ? "" : "s"} caught)`)
