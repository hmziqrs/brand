// Brand rule: spacing is whole 4px steps and text is a type token. The rule lives in @hmziq/brand-check; this runs it on the kit.
// Strict: any finding fails.
import { existsSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { checkSource } from "../packages/brand-check/index.js"

const root = fileURLToPath(new URL("..", import.meta.url))
const roots = [
  "packages/brand-astro/src",
  "packages/brand-core/src",
  "packages/brand-svelte/src/lib",
  "boilerplates",
  "apps/site/src",
].map((path) => join(root, path))

const missing = roots.filter((path) => !existsSync(path))
if (missing.length) {
  console.error(`check-scale: missing ${missing.map((path) => relative(root, path)).join(", ")}`)
  process.exit(1)
}

const findings = await checkSource(roots, { rules: ["scale"], cwd: root })
for (const f of findings) console.error(`${relative(root, f.file)}:${f.line ?? 0} ${f.snippet}`)
if (findings.length > 0) {
  console.error(`check-scale: ${findings.length} off the 4px grid or type scale`)
  process.exit(1)
}
console.log("check-scale: ok")
