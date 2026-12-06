import { existsSync } from "node:fs"
import { join, relative } from "node:path"
import { checkSource, type Finding } from "../packages/brand-check/index.ts"
import { classScans as scans, defines, root } from "./brand-scopes.ts"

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
