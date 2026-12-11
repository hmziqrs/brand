import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { color, readTheme, toHex } from "../packages/brand-core/src/color.ts";
import { themeColors } from "../packages/brand-core/src/head.ts";
import { freshSite, root, walk } from "./fresh-site-lib.ts";

const keep = process.argv.includes("--keep");
const fresh = freshSite({ prefix: "brand-third-party-", name: "brand-third-party", keep });
const systemCss = readFileSync(join(root, "packages/brand-core/system.css"), "utf8");
const hmziqPalette = readFileSync(join(root, "packages/brand-core/palette.css"), "utf8");

const palette = `:root,
.light {
  --background: oklch(0.99 0.003 250);
  --foreground: oklch(0.18 0.025 255);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.18 0.025 255);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.18 0.025 255);

  --primary: var(--brand);
  --primary-foreground: var(--on-brand);

  --secondary: oklch(0.955 0.008 250);
  --secondary-foreground: oklch(0.22 0.03 255);
  --muted: oklch(0.955 0.008 250);
  --muted-foreground: oklch(0.42 0.03 255);
  --accent: oklch(0.94 0.012 250);
  --accent-foreground: oklch(0.22 0.03 255);
  --destructive: var(--red);
  --border: oklch(0.89 0.01 250);
  --input: oklch(0.89 0.01 250);
  --ring: var(--brand-ink);

  --chart-1: var(--brand);
  --chart-2: var(--blue);
  --chart-3: var(--green);
  --chart-4: var(--purple);
  --chart-5: var(--yellow);

  --sidebar: oklch(0.975 0.004 250);
  --sidebar-foreground: oklch(0.18 0.025 255);
  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);
  --sidebar-accent: oklch(0.94 0.012 250);
  --sidebar-accent-foreground: oklch(0.22 0.03 255);
  --sidebar-border: oklch(0.89 0.01 250);
  --sidebar-ring: var(--ring);

  --red: oklch(0.52 0.2 25);
  --orange: oklch(0.58 0.14 70);
  --yellow: oklch(0.5 0.11 85);
  --yellow-fill: oklch(0.82 0.14 90);
  --green: oklch(0.48 0.13 155);
  --teal: oklch(0.49 0.09 195);
  --blue: oklch(0.5 0.16 255);
  --purple: oklch(0.52 0.18 300);
  --pink: oklch(0.53 0.17 350);
  --band: oklch(0.955 0.006 250);
  --on-orange: oklch(0.16 0.02 255);
  --highlight: oklch(0.86 0.14 95);

  --brand: oklch(0.49 0.17 255);
  --on-brand: oklch(0.99 0.003 250);
  --brand-ink: oklch(0.45 0.16 255);
  --brand-display: oklch(0.52 0.16 255);
  --orange-ink: oklch(0.5 0.13 70);

  --success: var(--green);
  --warning: var(--yellow);
  --info: var(--blue);

  --code-foreground: var(--foreground);
  --code-background: var(--card);
  --code-token-keyword: var(--brand-ink);
  --code-token-function: var(--blue);
  --code-token-string: var(--green);
  --code-token-string-expression: var(--green);
  --code-token-constant: var(--purple);
  --code-token-parameter: var(--foreground);
  --code-token-comment: var(--muted-foreground);
  --code-token-punctuation: var(--muted-foreground);
  --code-token-link: var(--blue);
  --code-token-inserted: var(--green);
  --code-token-deleted: var(--red);
  --code-token-changed: var(--yellow);

  --mark-square: var(--brand);
  --line: color-mix(in oklab, var(--foreground) 22%, transparent);
  --band-brand-muted: color-mix(in oklab, var(--foreground) 12%, var(--brand));
  --band-orange-muted: var(--band-brand-muted);
}

.dark,
[data-variant="glass-dark"] {
  --background: oklch(0.19 0.02 255);
  --foreground: oklch(0.97 0.004 250);
  --card: oklch(0.235 0.02 255);
  --card-foreground: oklch(0.97 0.004 250);
  --popover: oklch(0.235 0.02 255);
  --popover-foreground: oklch(0.97 0.004 250);

  --primary: var(--brand);
  --primary-foreground: var(--on-brand);

  --secondary: oklch(0.3 0.02 255);
  --secondary-foreground: oklch(0.97 0.004 250);
  --muted: oklch(0.3 0.02 255);
  --muted-foreground: oklch(0.72 0.02 250);
  --accent: oklch(0.32 0.025 255);
  --accent-foreground: oklch(0.97 0.004 250);
  --destructive: var(--red);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: var(--brand-ink);

  --chart-1: var(--brand);
  --chart-2: var(--blue);
  --chart-3: var(--green);
  --chart-4: var(--purple);
  --chart-5: var(--yellow);

  --sidebar: oklch(0.235 0.02 255);
  --sidebar-foreground: oklch(0.97 0.004 250);
  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);
  --sidebar-accent: oklch(0.3 0.02 255);
  --sidebar-accent-foreground: oklch(0.97 0.004 250);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: var(--ring);

  --red: oklch(0.73 0.17 25);
  --orange: oklch(0.76 0.13 70);
  --yellow: oklch(0.8 0.13 90);
  --yellow-fill: var(--yellow);
  --green: oklch(0.75 0.13 155);
  --teal: oklch(0.75 0.1 195);
  --blue: oklch(0.72 0.14 255);
  --purple: oklch(0.74 0.15 300);
  --pink: oklch(0.75 0.15 350);
  --band: oklch(0.235 0.02 255);
  --on-orange: oklch(0.15 0.02 255);
  --highlight: oklch(0.86 0.14 95);

  --brand: oklch(0.72 0.14 255);
  --on-brand: oklch(0.15 0.02 255);
  --brand-ink: var(--brand);
  --brand-display: var(--brand);
  --orange-ink: var(--orange);

  --success: var(--green);
  --warning: var(--yellow);
  --info: var(--blue);

  --code-foreground: var(--foreground);
  --code-background: var(--card);
  --code-token-keyword: var(--brand-ink);
  --code-token-function: var(--blue);
  --code-token-string: var(--green);
  --code-token-string-expression: var(--green);
  --code-token-constant: var(--purple);
  --code-token-parameter: var(--foreground);
  --code-token-comment: var(--muted-foreground);
  --code-token-punctuation: var(--muted-foreground);
  --code-token-link: var(--blue);
  --code-token-inserted: var(--green);
  --code-token-deleted: var(--red);
  --code-token-changed: var(--yellow);

  --mark-square: var(--brand);
  --line: color-mix(in oklab, var(--foreground) 22%, transparent);
  --band-brand-muted: color-mix(in oklab, var(--foreground) 12%, var(--brand));
  --band-orange-muted: var(--band-brand-muted);
}
`;

fresh.write(
  "astro.config.mjs",
  `import { defineConfig } from "astro/config"
import brand from "@hmziqrs/brand-astro/integration"

export default defineConfig({
  site: "https://acme.test",
  integrations: [brand({ site: "./src/site.ts", check: "error" })],
})
`,
);
fresh.write(
  "src/site.ts",
  `import { defineSite } from "@hmziqrs/brand-core/site"

export default defineSite({
  id: "acme",
  name: "Acme",
  shortName: "Acme",
  wordmark: "Acme",
  url: "https://acme.test",
  tagline: "Calm tools for busy teams.",
  description: "A neutral site on a blue and slate palette.",
  nav: [{ label: "Work", href: "/" }],
  footer: { columns: [{ title: "Acme", links: [{ label: "Work", href: "/" }] }] },
  icons: false,
})
`,
);
fresh.write("src/styles/palette.css", palette);
fresh.write(
  "src/styles/global.css",
  `@import "tailwindcss";
@import "@hmziqrs/brand-core/system.css";
@import "./palette.css";
@import "@hmziqrs/brand-astro/styles/base.css";
`,
);
fresh.write(
  "src/pages/index.astro",
  `---
import SiteHead from "#brand/blocks/site/site-head.astro"
import PageIntro from "#brand/blocks/site/page-intro.astro"
import Section from "#brand/blocks/site/section.astro"
import paletteCss from "../styles/palette.css?raw"
import "../styles/global.css"
import { site } from "#brand/site.ts"
---
<html lang="en" class="dark">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <SiteHead title={site.name} palette={paletteCss} icons={false} />
  </head>
  <body>
    <main class="mx-auto flex max-w-3xl flex-col gap-12 py-16">
      <PageIntro title="Acme" lede="Calm tools for busy teams." />
      <Section title="Blue, slate, nothing borrowed" lede="A neutral site with its own palette.">
        <p class="text-muted-foreground">The brand is blue. The page is slate. No orange in the brand slots.</p>
        <a class="text-brand-ink" href="https://acme.test">Acme</a>
      </Section>
    </main>
  </body>
</html>
`,
);
fresh.write(
  "brand.config.ts",
  `import { defineConfig } from "@hmziqrs/brand-check"

export default defineConfig({
  theme: "src/styles/palette.css",
  scopes: [{ name: "site", paths: ["src"], profile: "core", stylesheet: "src/styles/global.css" }],
})
`,
);

fresh.run("bun", ["run", "build"]);
const bin = join(fresh.app, "node_modules/@hmziqrs/brand-check/dist/bin/hmziq-brand.js");
const expect = (label: string, args: string[], status: number, pattern: RegExp): string => {
  const result = fresh.exec("bun", [bin, ...args], fresh.app);
  const output = `${result.stdout}${result.stderr}`;
  if (result.status !== status || !pattern.test(output)) {
    console.error(`${label}: expected exit ${status} and ${pattern}, got exit ${result.status}:\n${output}`);
    fresh.fail();
  }
  console.log(label);
  return output;
};

expect("hmziq-brand check passes on a profile core site", ["check"], 0, /Brand check passed/);
expect("hmziq-brand contrast passes from the config theme", ["contrast"], 0, /All 40 pairs pass AA in dark and light/);
expect(
  "hmziq-brand contrast passes with --theme",
  ["contrast", "--theme", "src/styles/palette.css"],
  0,
  /All 40 pairs pass AA in dark and light/,
);

const dist = join(fresh.app, "dist");
const cssFiles = [...walk(dist)].filter((file) => file.endsWith(".css"));
if (cssFiles.length === 0) fresh.fail("The built site shipped no CSS.");
const css = cssFiles.map((file) => readFileSync(file, "utf8")).join("\n");
const orange = css.match(/oklch\(\s*[^)]*?\s52(?:\.\d+)?\s*(?:\/[^)]*)?\)/g) ?? [];
if (orange.length > 0) {
  console.error(`The built CSS kept hmziq orange values: ${[...new Set(orange)].join(", ")}`);
  fresh.fail();
}

const expectedColors = themeColors(`${palette}\n${systemCss}`);
const actualColors = themeColors(css);
if (actualColors.dark !== expectedColors.dark || actualColors.light !== expectedColors.light) {
  console.error(
    `The built CSS resolves page colors ${JSON.stringify(actualColors)}, not the palette's ${JSON.stringify(expectedColors)}.`,
  );
  fresh.fail();
}
const hmziqColors = themeColors(`${hmziqPalette}\n${systemCss}`);
if (actualColors.dark === hmziqColors.dark && actualColors.light === hmziqColors.light) {
  fresh.fail("The built CSS still uses hmziq's page colors.");
}

const builtTheme = readTheme(css);
const hmziqTheme = readTheme(`${hmziqPalette}\n${systemCss}`);
const brand = { light: toHex(color(builtTheme.light, "brand").rgb), dark: toHex(color(builtTheme.dark, "brand").rgb) };
const hmziqBrand = {
  light: toHex(color(hmziqTheme.light, "brand").rgb),
  dark: toHex(color(hmziqTheme.dark, "brand").rgb),
};
if (brand.light === hmziqBrand.light || brand.dark === hmziqBrand.dark) {
  console.error(`The built CSS kept the hmziq brand ${JSON.stringify(brand)} instead of the palette's blue.`);
  fresh.fail();
}
const mark = {
  light: toHex(color(builtTheme.light, "mark-square").rgb),
  dark: toHex(color(builtTheme.dark, "mark-square").rgb),
};
if (mark.light !== brand.light || mark.dark !== brand.dark)
  fresh.fail("mark-square does not follow the palette brand.");

const html = readFileSync(join(dist, "index.html"), "utf8");
const meta = [...html.matchAll(/<meta\b[^>]*>/g)]
  .map((match) => match[0])
  .find((tag) => tag.includes('name="theme-color"'));
const content = meta?.match(/content="([^"]+)"/)?.[1];
if (content !== expectedColors.dark) {
  console.error(`theme-color reads ${content ?? "(none)"}, not the palette's ${expectedColors.dark}.`);
  fresh.fail();
}
console.log(
  `Built CSS and theme-color follow the palette (${relative(dist, cssFiles[0] ?? dist)}, brand ${brand.light} / ${brand.dark}).`,
);
fresh.done();
