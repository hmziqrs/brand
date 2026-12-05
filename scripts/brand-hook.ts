// Claude Code PostToolUse hook: runs the brand source rules on the one file an edit touched, with the gates' scopes.
// Exit 2 hands the findings back to the agent; anything outside the gates' scan roots passes untouched.
import { relative } from "node:path"
import { fileURLToPath } from "node:url"
import { checkSource, type SourceRule } from "../packages/brand-check/index.js"

const root = fileURLToPath(new URL("..", import.meta.url))
const astro = "boilerplates/astro-app/src/styles/app.css"
const svelte = ["packages/brand-svelte/src/lib/styles/kit.css", "packages/brand-core/theme.css"]
const scopes: [string, string | string[]][] = [
  ["packages/brand-astro/src/", astro],
  ["boilerplates/astro-app/src/", astro],
  ["apps/site/src/", "apps/site/src/styles/app.css"],
  ["packages/brand-svelte/src/lib/", svelte],
  ["boilerplates/svelte-app/src/", svelte],
  ["packages/brand-core/src/", astro],
]
const glob = (pattern: string) => (path: string) => new Bun.Glob(pattern).match(path)
const stock = (path: string) => glob("packages/brand-astro/src/starwind/**")(path) || glob("packages/brand-svelte/src/lib/ui/**")(path)
const combobox = glob("packages/brand-svelte/src/lib/ui/combobox/**")
const story = glob("packages/brand-svelte/src/lib/ui/**/*.stories.svelte")
const ownPage = "apps/site/src/components/own-page.astro"
const specimens = new Set([ownPage, "apps/site/src/components/slop-page.astro"])

const input = JSON.parse(await new Response(Bun.stdin.stream()).text()) as { tool_input?: { file_path?: string } }
const path = input.tool_input?.file_path
if (!path || !/\.(tsx?|css|astro|svelte)$/.test(path)) process.exit(0)
const file = relative(root, path)
const scope = scopes.find(([prefix]) => file.startsWith(prefix))
const coreCss = /^packages\/brand-core\/[^/]+\.css$/.test(file)
if (!scope && !coreCss) process.exit(0)

const isStock = stock(file) && !combobox(file)
const rules: SourceRule[] = ["motion"]
if (scope && !isStock) rules.push(...(file === ownPage ? [] : (["colors"] as const)), "labels")
if (!specimens.has(file)) rules.push("scale")
if (!isStock || story(file)) rules.push("scale-names")
if (scope) rules.push("classes")

const findings = await checkSource([path], { rules, cwd: root, stylesheet: scope?.[1] })
if (!findings.length) process.exit(0)
console.error(`Brand check failed on ${file} (fix these; the gates in bun run lint fail on them too):`)
for (const f of findings) console.error(`  ${f.line ?? 0}  ${f.rule}  ${f.snippet}  (${f.message})`)
process.exit(2)
