// Rebuilds @hmziq/brand-core's dist/ when its source changed since the last build, and does nothing otherwise.
// The hash covers src/, package.json and tsup.config.ts, and is stored at dist/.source-hash.
//
//   bun scripts/ensure-built.ts                    # in the kit
//   bun vendor/brand/scripts/ensure-built.ts       # from a site that has the kit as a submodule
//   bun scripts/ensure-built.ts --check            # exit 1 when dist is stale, build nothing
//   bun scripts/ensure-built.ts --force            # rebuild even when the hash matches
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

const core = fileURLToPath(new URL("../packages/brand-core/", import.meta.url))
const hashFile = join(core, "dist", ".source-hash")
const shown = (file: string): string => {
  const rel = relative(process.cwd(), file)
  return rel && !rel.startsWith("..") ? rel : file
}

function* files(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else yield path
  }
}

/** sha256 over each input's path and bytes, in path order. */
export function sourceHash(): string {
  const inputs = [...files(join(core, "src")), join(core, "package.json"), join(core, "tsup.config.ts")]
    .filter((file) => existsSync(file))
    .map((file) => [relative(core, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  const hash = createHash("sha256")
  for (const [name, file] of inputs) {
    hash.update(name).update("\0").update(readFileSync(file)).update("\0")
  }
  return hash.digest("hex")
}

if (import.meta.main) {
  const check = process.argv.includes("--check")
  const force = process.argv.includes("--force")
  const want = sourceHash()
  const have = existsSync(hashFile) ? readFileSync(hashFile, "utf8").trim() : ""
  const fresh = have === want && existsSync(join(core, "dist"))
  if (fresh && !force) process.exit(0)
  if (check) {
    console.error(`@hmziq/brand-core dist is ${have ? "stale" : "missing or unstamped"}: run bun ${shown(fileURLToPath(import.meta.url))}`)
    process.exit(1)
  }
  console.log(`Building @hmziq/brand-core (${have ? "source changed" : "no build stamp"})...`)
  const build = spawnSync("bun", ["run", "build"], { cwd: core, stdio: "inherit" })
  if (build.status !== 0) {
    console.error("@hmziq/brand-core build failed.")
    process.exit(build.status ?? 1)
  }
  // tsup cleans dist/ first, so the stamp is written after the build.
  writeFileSync(hashFile, `${want}\n`)
  console.log("@hmziq/brand-core is built.")
}
