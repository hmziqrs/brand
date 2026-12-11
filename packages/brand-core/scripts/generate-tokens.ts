import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildTokens } from "../src/tokens-build.ts";

const packageDir = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const css = ["palette.css", "system.css"].map((file) => readFileSync(join(packageDir, file), "utf8")).join("\n");
const out = join(packageDir, "src/tokens.json");
const next = `${JSON.stringify(buildTokens(css, readdirSync(join(repoRoot, "assets/fonts"))), null, 2)}\n`;
const check = process.argv.includes("--check");
const current = existsSync(out) ? readFileSync(out, "utf8") : "";

if (current === next) console.log("src/tokens.json is up to date.");
else if (check) {
  console.error("src/tokens.json is stale. Run: bun run --cwd packages/brand-core tokens");
  process.exit(1);
} else {
  writeFileSync(out, next);
  console.log("Wrote src/tokens.json.");
}
