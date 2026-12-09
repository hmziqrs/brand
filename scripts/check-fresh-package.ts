import { statSync } from "node:fs"
import { join, relative } from "node:path"
import { freshSite, walk } from "./fresh-site-lib.ts"

const keep = process.argv.includes("--keep")
const fresh = freshSite({ prefix: "brand-fresh-package-", name: "brand-fresh-package", keep })

fresh.write(
  "astro.config.mjs",
  `import { defineConfig } from "astro/config"
import brand from "@hmziq/brand-astro/integration"

export default defineConfig({
  site: "https://blog.hmziq.rs",
  integrations: [brand({ site: "./src/site.ts" })],
})
`,
)
fresh.write(
  "src/site.ts",
  `import { defineSite } from "@hmziq/brand-core/site"
import { hmziq } from "@hmziq/brand-core/presets/hmziq"

export default defineSite({ preset: hmziq, id: "blog", url: "https://blog.hmziq.rs" })
`,
)
fresh.write(
  "src/pages/index.astro",
  `---
import Mark from "#brand/components/mark.astro"
import "../styles/global.css"
---
<html lang="en" class="dark">
  <head><meta charset="utf-8" /><title>Mark</title></head>
  <body><main><h1>Mark</h1><Mark symbol="Bl" material={null} /></main></body>
</html>
`,
)

fresh.write(
  "smoke.ts",
  `import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { settings } from "@hmziq/brand-core/social-cards/settings"
import { signedCard } from "@hmziq/brand-core/social-cards/signed"
import { checkSource } from "@hmziq/brand-check"

const fonts = settings.fonts.map((name) => fileURLToPath(import.meta.resolve(\`@hmziq/brand-core/fonts/\${name}\`)))
const missing = fonts.filter((path) => !existsSync(path))
if (missing.length || typeof signedCard !== "function" || typeof checkSource !== "function") {
  console.error("missing:", missing)
  process.exit(1)
}
`,
)
fresh.run("bun", ["smoke.ts"])
fresh.run("bun", ["node_modules/.bin/hmziq-brand", "check", "src", "--rules", "colors,motion", "--no-html"])
fresh.run("bun", ["run", "build"])

const dist = join(fresh.app, "dist")
const files = [...walk(dist)].map((file) => relative(dist, file))
const textures = files.filter((file) => /(^|\/)_(brand|hmziq)\/textures\//.test(file) || /shader-textures\//.test(file))
const css = files.filter((file) => file.endsWith(".css"))
const cssBytes = css.reduce((sum, file) => sum + statSync(join(dist, file)).size, 0)

console.log(`CSS: ${css.length} file${css.length === 1 ? "" : "s"}, ${cssBytes} bytes (${(cssBytes / 1024).toFixed(1)} KiB)`)
if (textures.length) {
  console.error(`A Mark-only page shipped ${textures.length} texture${textures.length === 1 ? "" : "s"}:`)
  for (const file of textures.slice(0, 20)) console.error(`  ${file}`)
  fresh.fail()
}
console.log("Fresh package site builds with zero textures.")
fresh.done()
