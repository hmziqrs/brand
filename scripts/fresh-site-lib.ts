import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

export const root = fileURLToPath(new URL("..", import.meta.url))
const packages = ["brand-core", "brand-astro", "brand-check"] as const
type Manifest = { name: string; version: string; devDependencies?: Record<string, string>; peerDependencies?: Record<string, string> }
const manifest = (dir: string): Manifest => JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as Manifest

export interface FreshSite {
  temp: string
  app: string
  run(command: string, args: string[], cwd?: string): string
  write(path: string, text: string): void
  fail(): never
  done(): void
}

export function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else yield path
  }
}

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

  run("bun", [join(root, "scripts/ensure-built.ts")], root)
  for (const name of ["brand-check", "brand-astro"]) run("bun", ["run", "build"], join(root, "packages", name))

  temp = mkdtempSync(join(tmpdir(), options.prefix))
  const tarballs = join(temp, "tarballs")
  const app = join(temp, "site")
  mkdirSync(tarballs)
  mkdirSync(join(app, "src/pages"), { recursive: true })

  const tarball: Record<string, string> = {}
  for (const name of packages) {
    const dir = join(root, "packages", name)
    const before = new Set(readdirSync(tarballs))
    run("bun", ["pm", "pack", "--ignore-scripts", "--destination", tarballs], dir)
    const made = readdirSync(tarballs).find((file) => !before.has(file) && file.endsWith(".tgz"))
    if (!made) {
      console.error(`bun pm pack wrote no tarball for ${name}`)
      return fail()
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
        overrides: { "@hmziq/brand-core": tarball["@hmziq/brand-core"], "@hmziq/brand-check": tarball["@hmziq/brand-check"] },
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
