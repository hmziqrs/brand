import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const assetsOut = join(packageDir, "assets");
const socialOut = join(packageDir, ".social");
const socialSource = join(repoRoot, "assets/social/source");
const social = ["banners", "og", "parts", "settings", "signed", "site-cover", "thumbnail"];

rmSync(assetsOut, { recursive: true, force: true });
mkdirSync(join(assetsOut, "fonts"), { recursive: true });
cpSync(join(repoRoot, "assets/fonts"), join(assetsOut, "fonts"), { recursive: true });

rmSync(socialOut, { recursive: true, force: true });
mkdirSync(socialOut, { recursive: true });
for (const name of social) {
  const source = readFileSync(join(socialSource, `${name}.ts`), "utf8").replaceAll(
    "../../../packages/brand-core/src/",
    "../src/",
  );
  if (source.includes("../../../")) throw new Error(`${name}.ts still points outside @hmziqrs/brand-core: ../../../`);
  writeFileSync(join(socialOut, `${name}.ts`), source);
}

console.log(`Synced fonts into ${assetsOut} and social helpers into ${socialOut}.`);
