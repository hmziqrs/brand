// Brand rule: spacing, type, corners and shadows stay on the closed token set (BRAND.md sections 5 and 9). The rules live in @hmziq/brand-check; this runs them on the kit.
// Stock shadcn-svelte and Starwind keep the radius and shadow names theme.css aliases, so `scale-names` skips them; `scale` does not.
// Strict: any finding fails.
import { existsSync, readdirSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { checkSource } from "../packages/brand-check/index.js"

const root = fileURLToPath(new URL("..", import.meta.url))
const roots = [
  "packages/brand-astro/src",
  "packages/brand-core/src",
  "packages/brand-svelte/src/lib",
  "boilerplates/astro-app/src",
  "boilerplates/svelte-app/src",
  "apps/site/src",
  ...readdirSync(join(root, "packages/brand-core"))
    .filter((name) => name.endsWith(".css"))
    .map((name) => `packages/brand-core/${name}`),
].map((path) => join(root, path))
const specimens = ["apps/site/src/components/own-page.astro", "apps/site/src/components/slop-page.astro"]
const stock = [
  "packages/brand-astro/src/starwind/**",
  "packages/brand-svelte/src/lib/ui/**",
  "!packages/brand-svelte/src/lib/ui/combobox/**",
  "!packages/brand-svelte/src/lib/ui/**/*.stories.svelte",
]

const missing = roots.filter((path) => !existsSync(path))
if (missing.length) {
  console.error(`check-scale: missing ${missing.map((path) => relative(root, path)).join(", ")}`)
  process.exit(1)
}

const findings = [
  ...(await checkSource(roots, { rules: ["scale"], exempt: specimens, cwd: root })),
  ...(await checkSource(roots, { rules: ["scale-names"], exempt: stock, cwd: root })),
]
for (const f of findings) console.error(`${relative(root, f.file)}:${f.line ?? 0} ${f.snippet}`)
if (findings.length > 0) {
  console.error(`check-scale: ${findings.length} off the token set (spacing, type, radius, shadow)`)
  process.exit(1)
}
console.log("check-scale: ok")
