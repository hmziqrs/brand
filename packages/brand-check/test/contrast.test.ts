import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"

let dir = ""
const cli = join(import.meta.dir, "../bin/brand.ts")
const paletteCss = readFileSync(join(import.meta.dir, "../../brand-core/palette.css"), "utf8")
const run = (args: string[], cwd: string) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" })
const write = (root: string, path: string, text: string): string => {
  const file = join(root, path)
  mkdirSync(join(file, ".."), { recursive: true })
  writeFileSync(file, text)
  return file
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-contrast-"))
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe("contrast command", () => {
  test("measures the hmziq palette with no config", () => {
    const root = join(dir, "default")
    mkdirSync(root, { recursive: true })
    const out = run(["contrast"], root)
    expect(out.status).toBe(0)
    expect(out.stdout).toContain("pairs pass AA in dark and light")
  })

  test("measures a theme passed with --theme", () => {
    const root = join(dir, "themed")
    const palette = write(root, "src/palette.css", paletteCss)
    const out = run(["contrast", "--theme", palette], root)
    expect(out.status).toBe(0)
    expect(out.stdout).toContain("pairs pass AA")
  })

  test("uses brand.config theme when the flag is absent", () => {
    const root = join(dir, "configured")
    write(root, "src/palette.css", paletteCss)
    write(root, "brand.config.json", JSON.stringify({ theme: "src/palette.css", scopes: [] }))
    const out = run(["contrast"], root)
    expect(out.status).toBe(0)
    expect(out.stdout).toContain("pairs pass AA")
  })

  test("reports the required tokens a half-migrated palette misses", () => {
    const root = join(dir, "partial")
    const palette = write(root, "palette.css", ":root { --background: oklch(1 0 0); --foreground: oklch(0.1 0 0); --brand: oklch(0.5 0.2 255); --on-brand: oklch(1 0 0) }")
    const out = run(["contrast", "--theme", palette], root)
    expect(out.status).toBe(1)
    expect(out.stderr).toContain("missing light")
    expect(out.stderr).toContain("--brand-ink")
    expect(out.stderr).toContain("missing dark")
  })

  test("a missing theme file is a usage error", () => {
    const root = join(dir, "missing")
    mkdirSync(root, { recursive: true })
    const out = run(["contrast", "--theme", "nope.css"], root)
    expect(out.status).toBe(2)
    expect(out.stderr).toContain("Theme not found")
  })

  test("json output and help", () => {
    const root = join(dir, "json")
    mkdirSync(root, { recursive: true })
    const json = run(["contrast", "--format", "json"], root)
    expect(json.status).toBe(0)
    expect(JSON.parse(json.stdout).pass).toBe(true)
    const help = run(["contrast", "--help"], root)
    expect(help.status).toBe(0)
    expect(help.stdout).toContain("--theme")
  })
})