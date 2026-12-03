// A fresh Astro site that installs the kit as packages (not copies), for the checks that build one:
// check-fresh-package.ts and check-neutral.ts. Packs @hmziq/brand-core, @hmziq/brand-astro and
// @hmziq/brand-check into tarballs, writes a new Astro project in a temp folder and installs them.
// The caller writes its own config, site module and pages, then builds.
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

export const root = fileURLToPath(new URL("..", import.meta.url))
const packages = ["brand-core", "brand-astro", "brand-check"] as const
type Manifest = { name: string; version: string; devDependencies?: Record<string, string>; peerDependencies?: Record<string, string> }
const manifest = (dir: string): Manifest => JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))

export interface FreshSite {
  /** The temp folder (tarballs and the site). */
  temp: string
  /** The Astro project. */
  app: string
  /** Runs a command; prints its output and calls `fail()` when it exits non-zero. */
  run(command: string, args: string[], cwd?: string): string
  /** Writes a file under the app, making its folders. */
  write(path: string, text: string): void
  /** Cleans up (unless kept) and exits 1. */
  fail(): never
  /** Removes the temp folder unless kept. */
  done(): void
}

export function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else yield path
  }
}

/** Packs the kit, writes the project's package.json and installs. */
export function freshSite(options: { prefix: string; name: string; keep: boolean }): FreshSite {
  const { keep } = options
  let temp = ""
  const fail = (): never => {
    if (temp) console.error(keep ? `Temp project kept at ${temp}` : `Rerun with --keep to look at the temp project.`)
    if (temp && !keep) rmSync(temp, { recursive: true, force: true })
    process.exit(1)
  }
  const run = (command: string, args: string[], cwd: string = app): string => {
    const result = spawnSync(command, args, { cwd, encoding: "utf8" })
    if (result.status !== 0) {
      console.error(`${command} ${args.join(" ")} failed in ${cwd}:\n${result.stdout ?? ""}${result.stderr ?? ""}`)
      fail()
    }
    return result.stdout
  }

  // Core's dist must match its source before it is packed.
  run("bun", [join(root, "scripts/ensure-built.ts")], root)

  temp = mkdtempSync(join(tmpdir(), options.prefix))
  const tarballs = join(temp, "tarballs")
  const app = join(temp, "site")
  mkdirSync(tarballs)
  mkdirSync(join(app, "src/pages"), { recursive: true })

  // --ignore-scripts: packing must not rebuild core under other processes; ensure-built did that above.
  const tarball: Record<string, string> = {}
  for (const name of packages) {
    const dir = join(root, "packages", name)
    const before = new Set(readdirSync(tarballs))
    run("bun", ["pm", "pack", "--ignore-scripts", "--destination", tarballs], dir)
    const made = readdirSync(tarballs).find((file) => !before.has(file) && file.endsWith(".tgz"))
    if (!made) {
      console.error(`bun pm pack wrote no tarball for ${name}`)
      fail()
    }
    tarball[manifest(dir).name] = `file:${join(tarballs, made)}`
  }

  const astroKit = manifest(join(root, "packages/brand-astro"))
  const pin = (dep: string): string => astroKit.devDependencies?.[dep] ?? astroKit.peerDependencies?.[dep] ?? "latest"
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(app, path)), { recursive: true })
    writeFileSync(join(app, path), text)
  }
  write(
    "package.json",
    JSON.stringify(
      {
        name: options.name,
        private: true,
        type: "module",
        scripts: { build: "astro build" },
        imports: { "#brand/*": "@hmziq/brand-astro/*" },
        dependencies: {
          ...tarball,
          astro: pin("astro"),
          tailwindcss: pin("tailwindcss"),
          "@tailwindcss/vite": pin("@tailwindcss/vite"),
        },
        // Core is 0.x and not on npm yet: every copy of it comes from the tarball.
        overrides: { "@hmziq/brand-core": tarball["@hmziq/brand-core"] },
      },
      null,
      2,
    ),
  )
  write("src/styles/global.css", `@import "tailwindcss";\n@import "#brand/styles/index.css";\n`)

  console.log(`Fresh package site at ${temp}`)
  run("bun", ["install"], app)

  return {
    temp,
    app,
    run,
    write,
    fail,
    done: () => {
      if (!keep) rmSync(temp, { recursive: true, force: true })
    },
  }
}
