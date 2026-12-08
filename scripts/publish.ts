import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const packages = ["brand-core", "brand-check", "brand-astro", "brand-svelte"] as const
const dryRun = process.argv.includes("--dry-run")

type Manifest = { name: string; version: string }

for (const name of packages) {
  const dir = join(root, "packages", name)
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as Manifest
  if (dryRun) {
    console.log(`Would publish ${manifest.name}@${manifest.version} with bun publish --access public.`)
    continue
  }
  const view = spawnSync("bun", ["pm", "view", `${manifest.name}@${manifest.version}`, "version"], { cwd: root, encoding: "utf8" })
  if (view.status === 0) {
    console.log(`${manifest.name}@${manifest.version} is already on npm; skipping.`)
    continue
  }
  console.log(`Publishing ${manifest.name}@${manifest.version} with bun publish...`)
  const publish = spawnSync("bun", ["publish", "--access", "public"], { cwd: dir, stdio: "inherit" })
  if (publish.status !== 0) process.exit(publish.status ?? 1)
}

if (dryRun) console.log("Would run changeset tag after publishing.")

if (!dryRun) {
  const tag = spawnSync("bun", ["run", "changeset", "tag"], { cwd: root, stdio: "inherit" })
  if (tag.status !== 0) process.exit(tag.status ?? 1)
  console.log("Published every new package version and tagged the release.")
}
