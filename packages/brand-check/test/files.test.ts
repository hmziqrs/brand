import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { collect, sourceExtensions } from "../src/files.ts"

let dir = ""

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-files-"))
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const write = (root: string, path: string, text: string) => {
  const file = join(root, path)
  mkdirSync(join(file, ".."), { recursive: true })
  writeFileSync(file, text)
  return file
}

const git = (root: string, ...args: string[]) => {
  const out = spawnSync("git", args, { cwd: root, encoding: "utf8" })
  if (out.status !== 0) throw new Error(out.stderr)
}

const accept = (file: string) => sourceExtensions.test(file)
const ignoredDirs = ["node_modules", "dist", "build", "coverage", ".astro", ".wrangler", ".svelte-kit", "vendor"]

describe("collect", () => {
  test("uses git to skip ignored files and keeps untracked sources", async () => {
    const root = join(dir, "git")
    mkdirSync(root, { recursive: true })
    git(root, "init", "-q")
    write(root, ".gitignore", "generated/\n")
    write(root, "src/keep.css", ".a { color: red; }")
    write(root, "src/untracked.css", ".b { color: red; }")
    write(root, "src/generated/secret.css", ".c { color: red; }")
    git(root, "add", ".gitignore", "src/keep.css")

    const found = await collect([join(root, "src")], accept, root)

    expect(found.sort()).toEqual([join(root, "src/keep.css"), join(root, "src/untracked.css")].sort())
  })

  test("skips default-ignored directories and declaration files", async () => {
    const root = join(dir, "defaults")
    mkdirSync(root, { recursive: true })
    git(root, "init", "-q")
    write(root, "src/keep.css", ".a { color: red; }")
    for (const name of ignoredDirs) write(root, `src/${name}/skip.css`, ".b { color: red; }")
    write(root, "src/types.d.ts", "export type A = string\n")
    git(root, "add", "-f", "src")

    const found = await collect([join(root, "src")], accept, root)

    expect(found).toEqual([join(root, "src/keep.css")])
  })

  test("honors explicit file roots even when default ignored", async () => {
    const root = join(dir, "explicit")
    mkdirSync(root, { recursive: true })
    git(root, "init", "-q")
    const css = write(root, "dist/page.css", ".a { color: red; }")
    const types = write(root, "src/types.d.ts", "export type A = string\n")

    expect(await collect([css, types], accept, root)).toEqual([css, types])
  })

  test("walks outside git and still applies the default ignores", async () => {
    const root = join(dir, "plain")
    mkdirSync(root, { recursive: true })
    write(root, "src/keep.css", ".a { color: red; }")
    for (const name of ignoredDirs) write(root, `src/${name}/skip.css`, ".b { color: red; }")
    write(root, "src/types.d.ts", "export type A = string\n")

    const found = await collect([join(root, "src")], accept, root)

    expect(found).toEqual([join(root, "src/keep.css")])
  })

  test("still rejects missing roots", () => expect(collect([join(dir, "missing")], accept, dir)).rejects.toMatchObject({ code: "ENOENT" }))
})
