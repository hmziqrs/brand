import { mkdirSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { assertInstalled, freshSite, packageManifest, root, walk } from "./fresh-site-lib.ts"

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

fresh.write(
  "integration-check.mjs",
  `const integration = await import("@hmziq/brand-astro/integration")
if (typeof integration.default !== "function") throw new Error("the packed integration has no default export")
console.log("The packed @hmziq/brand-astro/integration loads in Node.")
`,
)
fresh.run("node", ["integration-check.mjs"])

const fixture = (name: string): string => {
  const dir = join(fresh.temp, name)
  mkdirSync(dir, { recursive: true })
  return dir
}
const writeTo = (dir: string, path: string, text: string): void => {
  mkdirSync(dirname(join(dir, path)), { recursive: true })
  writeFileSync(join(dir, path), text)
}
const expect = (label: string, result: { status: number | null; stdout: string; stderr: string }, status: number, output: RegExp): void => {
  if (result.status !== status || !output.test(`${result.stdout}${result.stderr}`)) {
    console.error(`${label}: expected exit ${status} and ${output}, got exit ${result.status}.\n${result.stdout}${result.stderr}`)
    fresh.fail()
  }
  console.log(`${label}.`)
}

const checkDir = fixture("check-fixture")
writeTo(
  checkDir,
  "package.json",
  JSON.stringify(
    {
      name: "brand-fresh-check",
      private: true,
      type: "module",
      dependencies: { "@hmziq/brand-check": fresh.tarballs["@hmziq/brand-check"] },
    },
    null,
    2,
  ),
)
writeTo(checkDir, "src/bad.ts", `export const accent = "text-red-500"\n`)
writeTo(checkDir, "src/clean.ts", `export const accent = "text-foreground"\n`)
fresh.run("bun", ["install"], checkDir)
assertInstalled(checkDir, ["@hmziq/brand-check"], (message) => fresh.fail(message))

const bin = join(checkDir, "node_modules/@hmziq/brand-check/dist/bin/hmziq-brand.js")
for (const runtime of ["node", "bun"]) {
  expect(
    `${runtime} hmziq-brand check exits 1 on one violation`,
    fresh.exec(runtime, [bin, "check", "src/bad.ts"], checkDir),
    1,
    /colors/,
  )
  expect(
    `${runtime} hmziq-brand check exits 0 on clean source`,
    fresh.exec(runtime, [bin, "check", "src/clean.ts"], checkDir),
    0,
    /Brand check passed/,
  )
}

const svelteDir = fixture("svelte-fixture")
const svelteKit = packageManifest(join(root, "packages/brand-svelte"))
writeTo(
  svelteDir,
  "package.json",
  JSON.stringify(
    {
      name: "brand-fresh-svelte",
      private: true,
      type: "module",
      dependencies: {
        "@hmziq/brand-core": fresh.tarballs["@hmziq/brand-core"],
        "@hmziq/brand-svelte": fresh.tarballs["@hmziq/brand-svelte"],
      },
      devDependencies: { svelte: svelteKit.devDependencies?.svelte ?? "^5.0.0" },
      overrides: { "@hmziq/brand-core": fresh.tarballs["@hmziq/brand-core"] },
    },
    null,
    2,
  ),
)
writeTo(
  svelteDir,
  "resolve.mjs",
  `import { readFileSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"

const path = (url) => (url.startsWith("file:") ? fileURLToPath(url) : url)
const kit = path(import.meta.resolve("@hmziq/brand-svelte"))
const css = path(import.meta.resolve("@hmziq/brand-svelte/styles/kit.css"))
if (!kit.endsWith("/dist/index.js")) throw new Error(\`resolved \${kit}, not the packed dist/index.js\`)
if (!readFileSync(kit, "utf8").includes("export")) throw new Error("the packed kit entry exports nothing")
if (statSync(css).size === 0 || !readFileSync(css, "utf8").includes("tailwindcss")) throw new Error("the packed kit stylesheet is empty")
console.log(\`Resolved \${kit} and \${css}.\`)
`,
)
fresh.run("bun", ["install"], svelteDir)
assertInstalled(svelteDir, ["@hmziq/brand-svelte", "@hmziq/brand-core"], (message) => fresh.fail(message))
for (const runtime of ["node", "bun"]) {
  fresh.run(runtime, ["--conditions=svelte", "resolve.mjs"], svelteDir)
  console.log(`${runtime} resolves @hmziq/brand-svelte and styles/kit.css from the tarball.`)
}

fresh.done()
