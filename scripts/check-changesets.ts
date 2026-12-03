// Every pending changeset follows the release format in .changeset/README.md:
// the body starts with "Breaking:", "Feature:" or "Fix:"; Breaking is a minor bump with a "Migrate:" block,
// Feature and Fix are patch bumps (0.x: minor means breaking). No major bumps while the kit is 0.x.
// Changesets written before the policy are listed in .changeset/pre-policy.json and skip the format check.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const dir = join(root, ".changeset")

type Bump = "patch" | "minor" | "major"
export type Changeset = { name: string; bumps: Record<string, string>; body: string }

/** Parses a changeset file: front matter of `"package": bump` lines, then the body. */
export function parseChangeset(name: string, text: string): Changeset {
  const match = text.replace(/^﻿/, "").match(/^---\r?\n([\s\S]*?)\r?\n?---\r?\n?([\s\S]*)$/)
  if (!match) throw new Error("no front matter (--- ... ---)")
  const bumps: Record<string, string> = {}
  for (const raw of match[1].split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const entry = line.match(/^(["']?)(.+?)\1\s*:\s*(\S+)\s*$/)
    if (!entry) throw new Error(`front matter line is not "package": bump: ${line}`)
    bumps[entry[2]] = entry[3]
  }
  return { name, bumps, body: match[2].trim() }
}

/** Problems with one changeset; `prePolicy` skips the body format and bump-type rules. */
export function lint(changeset: Changeset, packages: ReadonlyMap<string, string>, prePolicy: boolean): string[] {
  const problems: string[] = []
  for (const [pkg, bump] of Object.entries(changeset.bumps)) {
    if (!packages.has(pkg)) problems.push(`unknown package ${pkg}`)
    if (!["patch", "minor", "major"].includes(bump)) problems.push(`${pkg}: bump must be patch, minor or major, not ${bump}`)
    if (bump === "major" && (packages.get(pkg) ?? "0").startsWith("0.")) problems.push(`${pkg}: no major bumps while the kit is 0.x (minor is breaking)`)
  }
  if (prePolicy) return problems
  const kind = changeset.body.match(/^(Breaking|Feature|Fix):/)?.[1]
  if (!kind) {
    problems.push('body must start with "Breaking:", "Feature:" or "Fix:"')
    return problems
  }
  const want: Bump = kind === "Breaking" ? "minor" : "patch"
  for (const [pkg, bump] of Object.entries(changeset.bumps)) {
    if (bump !== "major" && bump !== want) {
      problems.push(
        kind === "Breaking"
          ? `${pkg}: a Breaking change is a minor bump in 0.x, not ${bump}`
          : `${pkg}: a ${kind} is a patch bump in 0.x (minor means breaking), not ${bump}`,
      )
    }
  }
  if (kind === "Breaking" && !/^\s*(?:\*\*)?Migrate:/m.test(changeset.body.replace(/^Breaking:.*$/m, ""))) {
    problems.push('a Breaking change needs a "Migrate:" block saying what a site changes')
  }
  return problems
}

/** Workspace package names and versions. */
function workspacePackages(): Map<string, string> {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { workspaces: string[] }
  const out = new Map<string, string>()
  for (const pattern of pkg.workspaces) {
    for (const file of new Bun.Glob(`${pattern}/package.json`).scanSync({ cwd: root })) {
      const manifest = JSON.parse(readFileSync(join(root, file), "utf8")) as { name?: string; version?: string }
      if (manifest.name) out.set(manifest.name, manifest.version ?? "0.0.0")
    }
  }
  return out
}

if (import.meta.main) {
  const allowFile = join(dir, "pre-policy.json")
  const allowed = new Set<string>(existsSync(allowFile) ? (JSON.parse(readFileSync(allowFile, "utf8")).changesets ?? []) : [])
  const packages = workspacePackages()
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .toSorted()
  const failures: string[] = []
  const skipped: string[] = []
  for (const name of files) {
    let problems: string[]
    try {
      problems = lint(parseChangeset(name, readFileSync(join(dir, name), "utf8")), packages, allowed.has(name))
    } catch (error) {
      problems = [(error as Error).message]
    }
    if (allowed.has(name)) skipped.push(name)
    for (const problem of problems) failures.push(`.changeset/${name}: ${problem}`)
  }
  const stale = [...allowed].filter((name) => !files.includes(name))

  if (failures.length) {
    console.error("Changesets that don't follow the release format (.changeset/README.md):")
    for (const failure of failures) console.error("  " + failure)
    process.exit(1)
  }
  const checked = files.length - skipped.length
  const notes = [
    skipped.length ? `${skipped.length} from before the policy skipped: ${skipped.join(", ")}` : "",
    stale.length ? `pre-policy.json lists released changesets, safe to remove: ${stale.join(", ")}` : "",
  ].filter(Boolean)
  console.log(`${checked} pending changeset${checked === 1 ? "" : "s"} follow the release format.${notes.length ? ` (${notes.join("; ")})` : ""}`)
}
