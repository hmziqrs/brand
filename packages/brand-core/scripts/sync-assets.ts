import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const packageDir = fileURLToPath(new URL("..", import.meta.url))
const repoRoot = fileURLToPath(new URL("../../..", import.meta.url))
const out = join(packageDir, "assets")
const socialSource = join(repoRoot, "assets/social/source")
const socialOut = join(out, "social/source")

rmSync(out, { recursive: true, force: true })
mkdirSync(socialOut, { recursive: true })
cpSync(join(repoRoot, "assets/fonts"), join(out, "fonts"), { recursive: true })

for (const name of readdirSync(socialSource).filter((file) => file.endsWith(".ts") && file !== "post-cover.ts")) {
  const source = readFileSync(join(socialSource, name), "utf8").replaceAll("../../../packages/brand-core/src/", "../../../src/")
  writeFileSync(join(socialOut, name), source)
}

console.log(`Synced fonts and social helpers into ${out}.`)
