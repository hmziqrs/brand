// A fresh Astro site that installs the kit as packages (not copies) builds, ships no unused textures,
// and stays small. Packs @hmziq/brand-core, @hmziq/brand-astro and @hmziq/brand-check into tarballs,
// installs them into a new Astro project in a temp folder (scripts/fresh-site-lib.ts), builds one
// page that shows only the Mark, asserts zero textures in the output and reports the CSS bytes.
// The site module uses the opt-in hmziq preset, so the packed preset export is exercised too.
//
// Part of `bun run check` (about 15 seconds with a warm Bun cache; the install needs the npm registry or the cache).
//
//   bun scripts/check-fresh-package.ts           # build, check, delete the temp project
//   bun scripts/check-fresh-package.ts --keep    # keep the temp project to look at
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
// A bare-tile Mark: no material, so the page references no texture at all.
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

fresh.run("bun", ["run", "build"])

const dist = join(fresh.app, "dist")
const files = [...walk(dist)].map((file) => relative(dist, file))
// The default folder is _brand/textures/; the old _hmziq/textures/ and the source folder count too.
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
