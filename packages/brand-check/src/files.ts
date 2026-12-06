import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { readdir, stat } from "node:fs/promises"
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path"
import picomatch from "picomatch"

export const sourceExtensions = /\.(tsx?|css|astro|svelte)$/
export const commentExtensions = /\.(?:[cm]?[jt]sx?|css|astro|svelte|html)$/

export async function collect(roots: readonly string[], accept: (file: string) => boolean, cwd: string): Promise<string[]> {
  const absolute = roots.map((root) => resolve(cwd, root))
  const missing = []
  const found = []
  for (const root of absolute) {
    const info = await stat(root).catch(() => null)
    if (!info) missing.push(root)
    else if (info.isFile()) found.push(root)
    else await walk(root, accept, found)
  }
  if (missing.length) {
    const error = new Error(`Scan root missing: ${missing.join(", ")}`) as Error & { code: string; missing: string[] }
    error.code = "ENOENT"
    error.missing = missing
    throw error
  }
  return found
}

async function walk(dir: string, accept: (file: string) => boolean, out: string[]) {
  const entries = await readdir(dir, { withFileTypes: true })
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue
    const path = join(dir, entry.name)
    let directory = entry.isDirectory()
    if (entry.isSymbolicLink()) directory = (await stat(path).catch(() => null))?.isDirectory() ?? false
    if (directory) await walk(path, accept, out)
    else if (accept(path)) out.push(path)
  }
}

export function exemption(exempt: readonly string[] | ((file: string) => boolean) | undefined, cwd: string): (file: string) => boolean {
  if (!exempt) return () => false
  if (typeof exempt === "function") return exempt
  const tests = exempt.map((glob) => {
    const negated = glob.startsWith("!")
    const pattern = negated ? glob.slice(1) : glob
    return { negated, match: picomatch(pattern, { dot: true }) }
  })
  return (file) => {
    const rel = toPosix(isAbsolute(file) ? relative(cwd, file) : file)
    const abs = toPosix(resolve(cwd, file))
    let out = false
    for (const { negated, match } of tests) if (match(rel) || match(abs)) out = !negated
    return out
  }
}

export const toPosix = (path: string) => (sep === "/" ? path : path.split(sep).join("/"))

const git = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 })

export function changedSince(rev: string, cwd: string): Set<string> {
  const top = git(cwd, ["rev-parse", "--show-toplevel"]).trim()
  const names = [...git(top, ["diff", "--name-only", "-z", rev, "--"]).split("\0"), ...git(top, ["ls-files", "-z", "--others", "--exclude-standard"]).split("\0")]
  return new Set(names.filter(Boolean).map((name) => resolve(top, name)))
}

export function sourceAt(rev: string, file: string) {
  try {
    return git(dirname(file), ["show", `${rev}:./${basename(file)}`])
  } catch {
    return ""
  }
}

interface Manifest {
  bin?: unknown
}

const nearestCache: Map<string, { dir: string; json: Manifest } | null> = new Map()

function nearest(name: string, dir: string): { dir: string; json: Manifest } | null {
  const key = join(dir, name)
  if (nearestCache.has(key)) return nearestCache.get(key) ?? null
  let found = null
  if (existsSync(key)) {
    try {
      found = { dir, json: JSON.parse(readFileSync(key, "utf8")) }
    } catch {
      found = { dir, json: {} }
    }
  } else if (dirname(dir) !== dir) found = nearest(name, dirname(dir))
  nearestCache.set(key, found)
  return found
}

export function isBin(file: string) {
  const pkg = nearest("package.json", dirname(file))
  if (!pkg) return false
  const bin = pkg.json?.bin
  const targets = typeof bin === "string" ? [bin] : bin && typeof bin === "object" ? Object.values(bin).map(String) : []
  return targets.some((target) => resolve(pkg.dir, target) === file)
}

export function lineAt(source: string, index: number) {
  let line = 1
  for (let i = 0; i < index && i < source.length; i++) if (source.charCodeAt(i) === 10) line++
  return line
}
