import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const shown = (file: string): string => {
  const rel = relative(process.cwd(), file)
  return rel && !rel.startsWith("..") ? rel : file
}

type Target = { name: string; dir: string; sources: string[] }

const targets: Target[] = [
  { name: "@hmziq/brand-core", dir: join(root, "packages/brand-core"), sources: ["src"] },
  { name: "@hmziq/brand-astro", dir: join(root, "packages/brand-astro"), sources: ["integration"] },
]

function* files(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else yield path
  }
}

function entries(target: Target): readonly (readonly [string, string])[] {
  return [...target.sources.flatMap((source) => [...files(join(target.dir, source))]), join(target.dir, "package.json"), join(target.dir, "tsup.config.ts")]
    .filter((file) => existsSync(file))
    .map((file) => [relative(target.dir, file).split(sep).join("/"), file] as const)
    .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
}

function sourceHash(target: Target): string {
  const hash = createHash("sha256")
  for (const [name, file] of entries(target)) {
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

function lock(dir: string): () => void {
  const dist = join(dir, "dist")
  const lockFile = join(dist, ".build-lock")
  mkdirSync(dist, { recursive: true })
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

function stampFile(target: Target): string {
  return join(target.dir, "dist", ".source-hash")
}

function stamped(target: Target): { want: string; have: string; fresh: boolean } {
  const want = sourceHash(target)
  const file = stampFile(target)
  const have = existsSync(file) ? readFileSync(file, "utf8").trim() : ""
  return { want, have, fresh: have === want && existsSync(join(target.dir, "dist")) }
}

function build(target: Target, force: boolean): number {
  const { want, have, fresh } = stamped(target)
  if (fresh && !force) return 0
  console.log(`Building ${target.name} (${have ? "source changed" : "no build stamp"})...`)
  // why: tsup's clean skips dot-files, so a stamp left in place would vouch for a failed build.
  rmSync(stampFile(target), { force: true })
  const result = spawnSync("bun", ["run", "build"], { cwd: target.dir, stdio: "inherit" })
  if (result.status !== 0) {
    console.error(`${target.name} build failed.`)
    return result.status ?? 1
  }
  if (sourceHash(target) !== want) {
    console.log(`${target.name} source changed during the build; left unstamped so the next run rebuilds.`)
    return 0
  }
  writeFileSync(stampFile(target), `${want}\n`)
  console.log(`${target.name} is built.`)
  return 0
}

function check(): boolean {
  let failed = false
  for (const target of targets) {
    const { have, fresh } = stamped(target)
    if (fresh) continue
    console.error(`${target.name} dist is ${have ? "stale" : "missing or unstamped"}: run bun ${shown(fileURLToPath(import.meta.url))}`)
    failed = true
  }
  return failed
}

function ensure(force: boolean): number {
  for (const target of targets) {
    if (!force && stamped(target).fresh) continue
    const release = lock(target.dir)
    let status = 1
    try {
      status = build(target, force)
    } finally {
      release()
    }
    if (status !== 0) return status
  }
  return 0
}

if (import.meta.main) {
  if (process.argv.includes("--check")) process.exit(check() ? 1 : 0)
  process.exit(ensure(process.argv.includes("--force")))
}
