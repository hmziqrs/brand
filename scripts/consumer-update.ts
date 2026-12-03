// Moves a site's kit submodule to a release tag and says what to change.
// Run from the site's repo root:
//
//   bun vendor/brand/scripts/consumer-update.ts            # latest release tag
//   bun vendor/brand/scripts/consumer-update.ts 0.4.0      # a version (or a full tag like @hmziq/brand-core@0.4.0)
//   bun vendor/brand/scripts/consumer-update.ts --dry-run  # only print the notes, change nothing
//
// Steps: fetch tags in the submodule, check out the tag, `bun install` at the site root, print every
// "Breaking:" and "Migrate:" block from the kit's CHANGELOG.md files between the old and new version,
// then build core if its source changed (ensure-built.ts). Commit the new submodule pointer yourself.
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"

const kit = fileURLToPath(new URL("..", import.meta.url))
const site = process.cwd()
const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const wanted = args.find((arg) => !arg.startsWith("-"))
const tagPrefix = "@hmziq/brand-core@"
const changelogs = ["brand-core", "brand-astro", "brand-check", "brand-svelte"].map((name) => join(kit, "packages", name, "CHANGELOG.md"))

function run(command: string, argv: string[], cwd: string, quiet = false): string {
  const result = spawnSync(command, argv, { cwd, encoding: "utf8", stdio: quiet ? "pipe" : ["inherit", "pipe", "inherit"] })
  if (result.status !== 0) {
    console.error(`${command} ${argv.join(" ")} failed in ${cwd}${result.stderr ? `:\n${result.stderr}` : ""}`)
    process.exit(result.status ?? 1)
  }
  return result.stdout ?? ""
}

type Version = [number, number, number, string]
const parse = (v: string): Version | null => {
  const m = v.match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.]+))?$/)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ?? ""] : null
}
export const compare = (a: string, b: string): number => {
  const x = parse(a)
  const y = parse(b)
  if (!x || !y) return 0
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return (x[i] as number) - (y[i] as number)
  if (x[3] === y[3]) return 0
  return x[3] === "" ? 1 : y[3] === "" ? -1 : x[3] < y[3] ? -1 : 1
}
const coreVersion = (): string => JSON.parse(readFileSync(join(kit, "packages/brand-core/package.json"), "utf8")).version

/** Changeset entries (top-level list items) under each version heading in a changelog. */
export function entries(text: string): { version: string; entry: string }[] {
  const out: { version: string; entry: string }[] = []
  const sections = text.split(/^## /m).slice(1)
  for (const section of sections) {
    const version = section.split("\n", 1)[0].trim()
    const body = section.slice(section.indexOf("\n") + 1)
    const items = body.split(/^- /m).slice(1)
    for (const item of items) out.push({ version, entry: item.replace(/^### .*$/gm, "").trim() })
  }
  return out
}

/** Every Breaking/Migrate entry with old < version <= new, once even when several packages list it. */
function notes(from: string, to: string): { version: string; entry: string }[] {
  const seen = new Set<string>()
  const out: { version: string; entry: string }[] = []
  for (const file of changelogs) {
    if (!existsSync(file)) continue
    for (const { version, entry } of entries(readFileSync(file, "utf8"))) {
      if (!(compare(version, from) > 0 && compare(version, to) <= 0)) continue
      if (!/(^|\n)\s*(?:[0-9a-f]{7,}: )?(Breaking|Migrate):/.test(entry)) continue
      const text = entry.replace(/^[0-9a-f]{7,}: /, "")
      if (seen.has(text)) continue
      seen.add(text)
      out.push({ version, entry: text })
    }
  }
  return out.toSorted((a, b) => compare(a.version, b.version))
}

if (import.meta.main) {
  if (!existsSync(join(kit, ".git"))) {
    console.error(`${kit} is not a git checkout (expected the kit as a git submodule).`)
    process.exit(1)
  }

  const from = coreVersion()
  run("git", ["fetch", "--tags", "--quiet", "origin"], kit, true)
  const tags = run("git", ["tag", "--list", `${tagPrefix}*`], kit, true)
    .split("\n")
    .map((tag) => tag.trim())
    .filter((tag) => parse(tag.slice(tagPrefix.length)))
    .toSorted((a, b) => compare(a.slice(tagPrefix.length), b.slice(tagPrefix.length)))
  if (!tags.length) {
    console.error(`No release tags (${tagPrefix}x.y.z) in ${kit}. Nothing to update to.`)
    process.exit(1)
  }
  const tag = wanted ? (wanted.startsWith(tagPrefix) ? wanted : `${tagPrefix}${wanted.replace(/^v/, "")}`) : (tags.at(-1) as string)
  if (!tags.includes(tag)) {
    console.error(`No tag ${tag}. Latest: ${tags.slice(-5).join(", ")}`)
    process.exit(1)
  }
  const to = tag.slice(tagPrefix.length)
  const where = relative(site, kit) || kit

  if (dryRun) {
    // The changelogs at the target tag, read without checking it out.
    const shown = new Set<string>()
    console.log(`Kit ${where}: ${from} -> ${to} (dry run)`)
    for (const name of ["brand-core", "brand-astro", "brand-check", "brand-svelte"]) {
      const show = spawnSync("git", ["show", `${tag}:packages/${name}/CHANGELOG.md`], { cwd: kit, encoding: "utf8" })
      if (show.status !== 0) continue
      for (const { version, entry } of entries(show.stdout)) {
        if (!(compare(version, from) > 0 && compare(version, to) <= 0) || !/(Breaking|Migrate):/.test(entry)) continue
        const text = entry.replace(/^[0-9a-f]{7,}: /, "")
        if (shown.has(text)) continue
        shown.add(text)
        console.log(`\n${version}\n${text}`)
      }
    }
    if (!shown.size) console.log("No breaking changes in between.")
    process.exit(0)
  }

  if (compare(to, from) < 0) console.warn(`Moving the kit back: ${from} -> ${to}.`)
  console.log(`Kit ${where}: ${from} -> ${to}`)
  run("git", ["-c", "advice.detachedHead=false", "checkout", "--quiet", tag], kit)
  run("bun", ["install"], site)

  const found = notes(from, to)
  if (found.length) {
    console.log(`\nBreaking changes between ${from} and ${to}:`)
    for (const { version, entry } of found) console.log(`\n${version}\n${entry}`)
  } else {
    console.log("\nNo breaking changes in between.")
  }

  const ensure = spawnSync("bun", [join(kit, "scripts/ensure-built.ts")], { cwd: site, stdio: "inherit" })
  if (ensure.status !== 0) process.exit(ensure.status ?? 1)
  console.log(`\nDone. Review the notes above, then commit the submodule: git add ${where}`)
}
