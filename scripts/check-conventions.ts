// Repo conventions the other gates don't cover: Astro page wiring goes through core's onPage / mountEach, theme state is
// written only by core's theme runtime, and bun.lock is the only lockfile.
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const tracked = Bun.spawnSync(["git", "ls-files", "-co", "--exclude-standard"], { cwd: root }).stdout.toString().split("\n").filter((file) => file && existsSync(join(root, file)))

const SOURCE = /^(packages\/[^/]+\/src|boilerplates\/[^/]+\/src|apps\/[^/]+\/src)\/.+\.(ts|js|mjs|svelte|astro|html)$/
const rules = [
  {
    name: "page lifecycle",
    pattern: /addEventListener\(\s*["'`]astro:page-load/,
    owner: "packages/brand-core/src/page.ts",
    fix: "wire elements with onPage / mountEach from @hmziq/brand-core/page",
  },
  {
    name: "theme runtime",
    pattern: /localStorage\.(?:get|set|remove)Item\(\s*["'`]theme["'`]|classList\.(?:add|remove|toggle)\(\s*["'`]dark["'`]/,
    owner: "packages/brand-core/src/theme.ts",
    fix: "use ThemeInit / ThemeToggle, or getTheme / setTheme from @hmziq/brand-core/theme",
  },
]

const problems: string[] = []
for (const file of tracked) {
  if (!SOURCE.test(file)) continue
  const lines = readFileSync(join(root, file), "utf8").split("\n")
  for (const rule of rules) {
    if (file === rule.owner) continue
    lines.forEach((line, i) => {
      if (rule.pattern.test(line)) problems.push(`${file}:${i + 1}  ${rule.name}: ${rule.fix}`)
    })
  }
}

const LOCKFILES = new Set(["package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb"])
for (const file of tracked) {
  if (LOCKFILES.has(file.split("/").pop() ?? "")) problems.push(`${file}  bun only: bun.lock is the only lockfile; delete it`)
}

if (problems.length) {
  console.error("Convention breaks:")
  for (const problem of problems) console.error(`  ${problem}`)
  process.exit(1)
}
console.log("Conventions hold: page lifecycle, theme runtime, bun-only lockfile.")
