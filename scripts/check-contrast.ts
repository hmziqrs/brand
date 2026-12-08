import { readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { kitPairs, measure, themeParity } from "../packages/brand-core/src/color.ts"
import type { Result } from "../packages/brand-core/src/color.ts"

const root = fileURLToPath(new URL("..", import.meta.url))
const theme = readFileSync(join(root, "packages/brand-core/theme.css"), "utf8")
const kit = readFileSync(join(root, "packages/brand-astro/src/styles/kit.css"), "utf8")
const combined = theme + "\n" + kit
const results: Result[] = [...measure(theme), ...measure(combined, kitPairs)]
const failed: Result[] = results.filter((r) => !r.pass)
const parity = themeParity(combined)

for (const r of results) {
  const mark = r.pass ? "ok  " : "FAIL"
  console.log(`${mark} ${r.label.padEnd(38)} dark ${r.ratio.dark.toFixed(1).padStart(4)}  light ${r.ratio.light.toFixed(1).padStart(4)}  (min ${r.min})`)
}

for (const problem of parity) console.error(`parity  ${problem}`)

if (failed.length) {
  console.error(`\n${failed.length} pair(s) below AA. Adjust the colors in packages/brand-core/theme.css.`)
}
if (parity.length) {
  console.error(`\n${parity.length} token(s) differ between themes without being colors. Themes may only change colors: fix packages/brand-core/theme.css.`)
}
if (failed.length || parity.length) process.exit(1)
console.log(`\nAll ${results.length} pairs pass AA in dark and light; the ${results.filter((r) => r.brand).length} brand orange pairs in dark.`)
console.log("Light, dark and glass-dark agree on every non-color token.")
