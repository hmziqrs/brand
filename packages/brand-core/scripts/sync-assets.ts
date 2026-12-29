import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const assetsOut = join(packageDir, "assets");
const fontsSrc = join(repoRoot, "assets/fonts");
const fontsOut = join(assetsOut, "fonts");
const socialOut = join(packageDir, ".social");
const socialSource = join(repoRoot, "assets/social/source");
const social = ["banners", "og", "parts", "settings", "signed", "site-cover", "thumbnail"];

mkdirSync(fontsOut, { recursive: true });
const wantedFonts = new Set(readdirSync(fontsSrc));
for (const existing of readdirSync(fontsOut)) {
  if (!wantedFonts.has(existing)) rmSync(join(fontsOut, existing), { recursive: true, force: true });
}
for (const name of wantedFonts) {
  const from = join(fontsSrc, name);
  const to = join(fontsOut, name);
  if (existsSync(to)) {
    const a = statSync(from);
    const b = statSync(to);
    if (a.size === b.size && a.mtimeMs <= b.mtimeMs) continue;
  }
  copyFileSync(from, to);
}

mkdirSync(socialOut, { recursive: true });
const wantedSocial = new Set(social.map((name) => `${name}.ts`));
for (const existing of readdirSync(socialOut)) {
  if (!wantedSocial.has(existing)) rmSync(join(socialOut, existing), { recursive: true, force: true });
}
for (const name of social) {
  const source = readFileSync(join(socialSource, `${name}.ts`), "utf8").replaceAll(
    "../../../packages/brand-core/src/",
    "../src/",
  );
  if (source.includes("../../../")) throw new Error(`${name}.ts still points outside @hmziqrs/brand-core: ../../../`);
  const target = join(socialOut, `${name}.ts`);
  if (existsSync(target) && readFileSync(target, "utf8") === source) continue;
  writeFileSync(target, source);
}

console.log(`Synced fonts into ${assetsOut} and social helpers into ${socialOut}.`);
