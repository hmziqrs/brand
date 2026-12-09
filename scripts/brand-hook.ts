import { existsSync } from "node:fs"
import { isAbsolute, relative } from "node:path"
import { checkSource, type Finding, type SourceRule } from "../packages/brand-check/index.ts"
import { classScans, exempt, root, roots, under } from "./brand-scopes.ts"

const input = JSON.parse(await new Response(Bun.stdin.stream()).text()) as { tool_input?: { file_path?: string } }
const path = input.tool_input?.file_path
if (!path || !/\.(m?[jt]sx?|cjs|css|astro|svelte|html)$/.test(path) || !existsSync(path)) process.exit(0)
const file = relative(root, path)
if (file.startsWith("..") || isAbsolute(file)) process.exit(0)

if (/\.(?:[cm]?[jt]s|[jt]sx?|svelte|astro)$/.test(path)) {
  const oxlint = Bun.spawnSync(["bunx", "oxlint", "--deny-warnings", "--report-unused-disable-directives-severity=error", path], { cwd: root, stdout: "pipe", stderr: "pipe" })
  if (oxlint.exitCode !== 0) {
    console.error(`${oxlint.stdout.toString()}${oxlint.stderr.toString()}`.trim())
    process.exit(2)
  }
}

const run = (rules: SourceRule[], options: Parameters<typeof checkSource>[1] = {}) => checkSource([path], { rules, cwd: root, ...options })
const report = (findings: Finding[], why: string) => {
  if (!findings.length) return
  console.error(`Brand check failed on ${file} (${why}):`)
  for (const f of findings) console.error(`  ${f.line ?? 0}  ${f.rule}  ${f.snippet}  (${f.message})`)
  process.exit(2)
}

if (under(roots.comments, file)) {
  const gated = await Promise.all([
    run(["comments"], { exempt: exempt.comments }),
    run(["suppressions"], { exempt: exempt.suppressions }),
  ])
  report(gated.flat(), "remove what you added; bun run lint fails on it too")
}

if (!/\.(tsx?|css|astro|svelte)$/.test(file) || !under(roots.scale, file)) process.exit(0)
const scope = classScans.find(([dir]) => under([dir], file))
const inKit = under(roots.kit, file)
const findings = await Promise.all([
  run(["motion"]),
  run(["scale"], { exempt: exempt.scale }),
  run(["scale-names"], { exempt: exempt.scaleNames }),
  inKit ? run(["colors"], { exempt: exempt.colors }) : [],
  inKit ? run(["labels"], { exempt: exempt.labels }) : [],
  scope ? run(["classes"], { stylesheet: scope[1] }) : [],
])
report(findings.flat(), "fix these; the gates in bun run lint fail on them too")
