import { existsSync } from "node:fs"
import { join, relative } from "node:path"
import { checkSource } from "../packages/brand-check/index.ts"
import { exempt, root, roots as scopes } from "./brand-scopes.ts"

const roots = scopes.scale.map((path) => join(root, path))

const missing = roots.filter((path) => !existsSync(path))
if (missing.length) {
  console.error(`check-scale: missing ${missing.map((path) => relative(root, path)).join(", ")}`)
  process.exit(1)
}

const findings = [
  ...(await checkSource(roots, { rules: ["scale"], exempt: exempt.scale, cwd: root })),
  ...(await checkSource(roots, { rules: ["scale-names"], exempt: exempt.scaleNames, cwd: root })),
]
for (const f of findings) console.error(`${relative(root, f.file)}:${f.line ?? 0} ${f.snippet}`)
if (findings.length > 0) {
  console.error(`check-scale: ${findings.length} off the token set (spacing, type, radius, shadow)`)
  process.exit(1)
}
console.log("check-scale: ok")
