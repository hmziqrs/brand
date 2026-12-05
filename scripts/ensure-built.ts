// Rebuilds @hmziq/brand-core's dist/ when its source changed since the last build, and does nothing otherwise.
// The hash covers src/, package.json and tsup.config.ts, and is stored at dist/.source-hash.
//
//   bun scripts/ensure-built.ts                    # in the kit
//   bun vendor/brand/scripts/ensure-built.ts       # from a site that has the kit as a submodule
//   bun scripts/ensure-built.ts --check            # exit 1 when dist is stale, build nothing
//   bun scripts/ensure-built.ts --force            # rebuild even when the hash matches
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

const core = fileURLToPath(new URL("../packages/brand-core/", import.meta.url))
const hashFile = join(core, "dist", ".source-hash")
const lockFile = join(core, "dist", ".build-lock")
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

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM"
  }
}

function lock(): () => void {
  mkdirSync(join(core, "dist"), { recursive: true })
  const pause = new Int32Array(new SharedArrayBuffer(4))
  for (;;) {
    try {
      writeFileSync(lockFile, String(process.pid), { flag: "wx" })
      return () => rmSync(lockFile, { force: true })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error
    }
    let holder: number
    try {
      holder = Number(readFileSync(lockFile, "utf8"))
    } catch {
      continue
    }
    const orphan = holder > 0 ? !alive(holder) : Date.now() - (statSync(lockFile, { throwIfNoEntry: false })?.mtimeMs ?? Date.now()) > 10_000
    if (orphan) rmSync(lockFile, { force: true })
    else Atomics.wait(pause, 0, 0, 200)
  }
}

function stamped(): { want: string; have: string; fresh: boolean } {
  const want = sourceHash()
  const have = existsSync(hashFile) ? readFileSync(hashFile, "utf8").trim() : ""
  return { want, have, fresh: have === want && existsSync(join(core, "dist")) }
}

function build(force: boolean): number {
  const { want, have, fresh } = stamped()
  if (fresh && !force) return 0
  console.log(`Building @hmziq/brand-core (${have ? "source changed" : "no build stamp"})...`)
  // tsup's clean skips dot-files, so a stamp left in place would vouch for a failed build.
  rmSync(hashFile, { force: true })
  const result = spawnSync("bun", ["run", "build"], { cwd: core, stdio: "inherit" })
  if (result.status !== 0) {
    console.error("@hmziq/brand-core build failed.")
    return result.status ?? 1
  }
  if (sourceHash() !== want) {
    console.log("@hmziq/brand-core source changed during the build; left unstamped so the next run rebuilds.")
    return 0
  }
  writeFileSync(hashFile, `${want}\n`)
  console.log("@hmziq/brand-core is built.")
  return 0
}

if (import.meta.main) {
  const check = process.argv.includes("--check")
  const force = process.argv.includes("--force")
  if (check) {
    const { have, fresh } = stamped()
    if (!fresh) console.error(`@hmziq/brand-core dist is ${have ? "stale" : "missing or unstamped"}: run bun ${shown(fileURLToPath(import.meta.url))}`)
    process.exit(fresh ? 0 : 1)
  }
  if (!force && stamped().fresh) process.exit(0)
  const release = lock()
  let status = 1
  try {
    status = build(force)
  } finally {
    release()
  }
  process.exit(status)
}
