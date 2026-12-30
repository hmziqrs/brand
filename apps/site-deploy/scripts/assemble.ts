import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const site = join(root, "apps/site/dist");
const out = join(root, "apps/site-deploy/dist");

for (const build of [site]) {
  if (!existsSync(join(build, "index.html"))) {
    console.error(`Missing build: ${build}`);
    process.exit(1);
  }
}

rmSync(out, { recursive: true, force: true });
cpSync(site, out, { recursive: true });

const pagefindDir = join(out, "pagefind");
const UNUSED_PAGEFIND_PREFIXES = [
  "pagefind-ui.",
  "pagefind-component-ui.",
  "pagefind-highlight.",
  "pagefind-modular-ui.",
];
if (existsSync(pagefindDir)) {
  for (const name of readdirSync(pagefindDir)) {
    if (UNUSED_PAGEFIND_PREFIXES.some((prefix) => name.startsWith(prefix))) {
      rmSync(join(pagefindDir, name), { force: true });
    }
  }
  const loader = readFileSync(join(pagefindDir, "pagefind.js"), "utf8");
  const loaded = new Set(loader.match(/pagefind-[a-z-]+\.js(?:on)?\b/g));
  const missing = [...loaded].filter((name) => !existsSync(join(pagefindDir, name)));
  if (missing.length > 0) {
    console.error(`pagefind.js loads files this build does not have: ${missing.join(", ")}`);
    process.exit(1);
  }
}

const astroDir = join(out, "_astro");
const headersFile = join(out, "_headers");
if (existsSync(astroDir) && existsSync(headersFile)) {
  const assets = readdirSync(astroDir);
  const appCss = assets.find((name) => /^app\.[^.]+\.css$/.test(name));
  const latinFont = assets.find((name) => /^onest-latin-wght-normal\.[^.]+\.woff2$/.test(name));
  const arabicFont = assets.find((name) => /^noto-sans-arabic-arabic-wght-normal\.[^.]+\.woff2$/.test(name));
  const rootHints: string[] = [];
  if (appCss) rootHints.push(`  Link: </_astro/${appCss}>; rel=preload; as=style`);
  if (latinFont) rootHints.push(`  Link: </_astro/${latinFont}>; rel=preload; as=font; type=font/woff2; crossorigin`);
  let headers = readFileSync(headersFile, "utf8");
  if (rootHints.length > 0) {
    headers = headers.replace(
      "  Cache-Control: public, max-age=0, must-revalidate\n",
      `  Cache-Control: public, max-age=0, must-revalidate\n${rootHints.join("\n")}\n`,
    );
  }
  if (arabicFont) {
    headers = `${headers.trimEnd()}\n\n/ar/*\n  Link: </_astro/${arabicFont}>; rel=preload; as=font; type=font/woff2; crossorigin\n`;
  }
  writeFileSync(headersFile, headers);
}

console.log(`Assembled ${out}`);
