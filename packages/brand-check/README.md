<p align="center">
  <a href="https://brand.hmziq.rs">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup.svg" />
      <img src="https://raw.githubusercontent.com/hmziqrs/brand/master/assets/logos/exports/hmziq/lockup-light.svg" alt="hmziq" height="48" />
    </picture>
  </a>
</p>

<h1 align="center">@hmziqrs/brand-check</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@hmziqrs/brand-check"><img src="https://img.shields.io/npm/v/@hmziqrs/brand-check?label=npm&color=cb3837" alt="npm version" /></a>
  <a href="https://bun.sh"><img src="https://img.shields.io/badge/Bun-1.5-f472b6?logo=bun&logoColor=white" alt="Bun 1.5" /></a>
  <a href="https://github.com/hmziqrs/brand/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-free_for_personal_use-blue" alt="License: free for personal use" /></a>
</p>

<p align="center">
  <a href="https://brand.hmziq.rs"><b>Website</b></a> ·
  <a href="https://brand.hmziq.rs/docs/"><b>Docs</b></a> ·
  <a href="https://github.com/hmziqrs/brand"><b>GitHub</b></a> ·
  <a href="https://github.com/hmziqrs/brand/blob/master/CHANGELOG.md"><b>Changelog</b></a>
</p>

The hmziq brand rules as a check: theme colors only, no movement on hover, no
mono or tracked uppercase labels, spacing and type on the scale, nothing above a
page's h1. It runs on source files and on built HTML. Bun 1.5 runs lint and
format natively from `[lint]` and `[fmt]` in `bunfig.toml`, and the same
package ships optional Node oxlint/oxfmt presets and a strict TypeScript preset.

```sh
bun add -D @hmziqrs/brand-check
bunx hmziq-brand init
```

On Node, install `oxlint` and `oxfmt` too (plus `oxlint-tsgolint` for
type-aware lint rules).

The `hmziq-brand` command runs on Bun.

## Commands

| Command                    | What it does                                                 |
| -------------------------- | ------------------------------------------------------------ |
| `check [paths...]`         | Runs the brand rules on source files and built pages         |
| `lint [paths...]`          | Runs `bun lint` (or `oxlint` on Node) with the shared preset |
| `fmt [--check] [paths...]` | Runs `bun fmt` (or `oxfmt` on Node) with the shared config   |
| `hook`                     | Checks the file an editing agent just wrote                  |
| `contrast`                 | Measures a palette's contrast pairs in light and dark        |
| `i18n`                     | Audits Paraglide message packs, or searches with `find`      |
| `find <need>`              | Finds the primitive and driver for a UI need                 |
| `show <Name> [...]`        | Prints compact docs, props, or full markdown                 |
| `families`                 | Lists the component families and their drivers               |
| `init`                     | Writes config files, `AGENTS.md` rules, and bundled skills   |
| `doctor`                   | Checks packages, icons, sitemap, theme and tools             |
| `review`                   | Screenshots the built site next to reference sites           |
| `upgrade`                  | Moves the brand packages to the latest version               |

`hmziq-brand <command> --help` lists a command's options. Exit 1 means a
finding is an error; exit 2 is a usage or config error.

### check

With no paths, every scope in the nearest `brand.config.ts` runs. With paths,
only the scopes that cover them run, limited to those paths. Without a config,
the source rules run on `./src` and the HTML rules on `./dist` when it holds
built pages.

| Option                |                                                                               |
| --------------------- | ----------------------------------------------------------------------------- |
| `--rules a,b`         | Run only these rules. `comments` runs only when named                         |
| `--since <rev>`       | `comments` and `suppressions` report only what is new since this git revision |
| `--html <dir>`        | Run the HTML rules on this folder of built pages                              |
| `--no-html`           | Skip the HTML rules                                                           |
| `--stylesheet <css>`  | The Tailwind entry stylesheet for `classes`, over the scopes' own             |
| `--compact`           | Coalesce repeated `literal-text` findings per line and shorten headers        |
| `--errors-only`       | Omit warnings from output                                                     |
| `--max <n>`           | Stop printing findings after `n` entries                                      |
| `--format text\|json` | Output format, `text` by default (JSON is minified)                           |
| `--warn <rule>`       | Report this rule as a warning, not an error (repeatable, or `a,b`)            |

Run it after the site's build, so the HTML rules see fresh pages. When a
scope sets `html` and that folder is missing or holds no `.html` files,
`check` prints a warning naming the HTML rules that did not run, instead of
passing quietly. `--no-html` skips the HTML rules and the warning.

A finding that repeats on many pages is printed once, with the number of other
pages. The `brand()` Astro integration runs the same rules at the end of the build.
There `missing-asset` is a warning, because a later build step can add the file.

### doctor

Checks the config, framework, brand package versions, stylesheet, lint tools,
registry and runtime. It asks npm for the latest version of the brand packages
and only warns when it cannot reach npm. In the `hmziq` profile it also checks
the site config and the built pages, when they exist:

| Check       | Fails when                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `site`      | A site in the hmziq roster does not use the preset, or its maker differs or is off                                               |
| `textures`  | The build uses a material and `@hmziqrs/brand-textures` is not installed                                                         |
| `favicon`   | `favicon.svg` is still the starter's icon, is flat when the site has a material, or has a texture when its family entry has none |
| `manifest`  | The name in `site.webmanifest` is not the site's name                                                                            |
| `sitemap`   | The build lacks `sitemap-index.xml` or `sitemap-0.xml`, or robots.txt omits the index                                            |
| `dark-card` | The dark `--card` in the built CSS differs from `--background`                                                                   |

When one of these fails on a build that is older than the site's sources or the
installed kit, `doctor` says to rebuild first.

### review

```sh
hmziq-brand review
hmziq-brand review --url http://localhost:4321 --path /pricing/
hmziq-brand review --against https://example.com --out .review
```

Serves the built site and screenshots the home page, a docs page, the blog
index, a blog post, the changelog and the 404, at 1440 and 390 wide, in dark and
light. Each page is saved as viewport-sized tiles plus one of the footer. The
second tile is taken after scrolling, so a header that is not sticky is missing
from it. `--path` adds pages.

It takes the same pages from the reference sites and puts header next to header
and footer next to footer in one image. The `hmziq` profile compares with
https://blog.hmziq.rs and, for the landing page, https://brand.hmziq.rs, which it
captures from top to bottom. `--against` replaces them and `--no-against` turns
them off. A default reference is skipped while its live pages do not use the kit.

At 1440 it measures the page too. It reports a heading with its text beside it,
glass on the plain page and glass inside glass.

A capture that fails is tried three times, and the other pages go on. The output
ends with the captures still missing.

It prints the image paths grouped by what to look at, and exits 1 for one of
those, for sideways scrolling, for a console error or for a missing capture. It uses Playwright when the project
can resolve it, then the `agent-browser` command. Images go to a temp folder, or
to `--out`, which gets its own `.gitignore` if it has none.

### upgrade

```sh
hmziq-brand upgrade --dry-run
hmziq-brand upgrade
```

Moves every `@hmziqrs/brand-*` package in the repository to the latest version.
Run it from the site's folder. It needs Bun and a clean git tree, and stops
before changing anything if there are uncommitted changes or the packages'
latest versions differ. `--dry-run` also works on a tree with changes. It never
commits or pushes.

It records what `check` already reports, writes the version into every
`package.json`, runs `bun install`, and deletes the Astro, Vite, SvelteKit and
Paraglide caches that git does not track. It refreshes the brand skills (and
their `references/` files) that are already in `.agents/skills` and
`.claude/skills`, in the site's folder and the folders above it up to the top of
the git repository. Then it runs the type check and build scripts, `check` and
`doctor`. The findings it lists are the ones the old version did not report.
When every package is already on the latest version, it only refreshes the
skills. `--dry-run` prints the steps.

A site older than this command can run it with
`bunx --package @hmziqrs/brand-check@latest hmziq-brand upgrade`.

### lint

Runs Bun 1.5 native `bun lint` (or `oxlint` when installed locally or on Node)
with `@hmziqrs/brand-check/oxlint`. Under Bun, `--type-aware` and
`@hmziqrs/brand-check/oxlint/type-aware` are always enabled; on Node they are
added when `oxlint-tsgolint` is installed. It always passes `--deny-warnings`
and `--report-unused-disable-directives-severity=error`.

A local `oxlint.config.*` that already extends those presets (directly or
through another config) is passed with `-c` as it is. Any other local
`oxlint.config.*` or `.oxlintrc.json` is layered on top of the presets it leaves
out, so a preset is never extended twice. `-c` on the command line skips all of
this. Other options and paths go to `bun lint` or `oxlint` unchanged.

### fmt

Runs Bun 1.5 native `bun fmt` (or `oxfmt` when installed locally or on Node)
with the shared config. A local `.oxfmtrc.json` or `.oxfmtrc.jsonc` is merged on
top of it: its keys win, and its `ignorePatterns` are added to the shared ones,
so a file that only sets `ignorePatterns` keeps the shared style. The shared
config ignores `**/dist/**`, `**/dist.next/**`, `**/dist.old/**`, `**/.astro/**`,
`**/.svelte-kit/**`, `**/.expo/**`, `**/.turbo/**` and `**/.wrangler/**`. A
local `oxfmt.config.*`, or `-c`, replaces the shared config. `--check` lists the
files that would change.

### hook

Checks the files an edit tool just wrote against every scope that owns them,
and runs `bun lint` under Bun (or `oxlint` when installed) on them with the same
presets and flags as `lint`, including `--type-aware`. It reads Claude Code
`PostToolUse` JSON from stdin, or takes `--file <path>` (repeatable) from any
other agent. When a scope enables `comments` or `suppressions`, it reports only
what is new since `HEAD` (or the scope's `since` revision), so editing an old
file is not blocked by existing code. It exits 2 with the findings on stderr,
and 0 when the file is clean or outside every scope. `init --hook` writes the
Claude Code settings:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "cd \"$CLAUDE_PROJECT_DIR\" && ./node_modules/.bin/hmziq-brand hook",
            "timeout": 10
          }
        ]
      }
    ]
  }
}
```

### contrast

Joins a palette with `@hmziqrs/brand-core/system.css` and measures every
contrast pair in light and dark. It fails when a pair is below AA, when the
palette leaves out a token listed in `paletteTokens`
(`@hmziqrs/brand-core/palette`), or when light and dark disagree on a
non-color token. The palette is `--theme <palette.css>` (repeatable), else
`theme` in `brand.config.ts`, else hmziq's own. Kit status pairs are added
when `@hmziqrs/brand-astro` is installed. Needs `@hmziqrs/brand-core` next to
the checker.

```sh
hmziq-brand contrast --theme src/styles/palette.css
hmziq-brand contrast --failures-only
```

### i18n

Audits Paraglide message packs (`--project`, `--outdir`, `--term`, `--strict`, `--format text|json`), or searches existing English/brand keys before adding copy:

```sh
hmziq-brand i18n find "sign in"
```

### init

Writes `brand.config.ts` and `[fmt]`/`[lint]` in `bunfig.toml` under Bun (or
`oxlint.config.ts` and `.oxfmtrc.json` under Node). It finds the Tailwind
stylesheet for the `ui` scope, and never touches an existing `tsconfig.json`: it
prints the `extends` line to add. It copies the bundled agent skills
(`brand-ui`, `brand-migrate`, `brand-translate`, `brand-i18n-audit` and their
`references/` files) into `.agents/skills/` and `.claude/skills/` at the top of
the git repository (`--non-ui` keeps only `brand-migrate`). In a SvelteKit site
with `tsrs@7.1.0` it adds the patch `vite build` needs under Bun: a file in
`patches/` and a `patchedDependencies` entry. It also writes three hmziq-brand rules to
`AGENTS.md`: run `find` before building UI, use a family recipe instead of a
preset component, and give each new shared component a family or job and a docs
entry. An existing `AGENTS.md` is never rewritten: `init` appends only the rules
it lacks, keeps its line endings, and a second run changes nothing.

| Option     |                                                                                        |
| ---------- | -------------------------------------------------------------------------------------- |
| `--non-ui` | Skip the UI scope and UI-only skills; keep `comments`, `suppressions`, `brand-migrate` |
| `--hook`   | Also write `.claude/settings.json` with the `hook` command                             |
| `--force`  | Overwrite files that exist, except AGENTS.md; bunfig.toml keeps its `ignorePatterns`   |

## Find a component

Run these before you build UI. They read the registry bundled in this package, so they need no network.

```sh
bunx hmziq-brand find "on this page" --compact   # primitive, driver, subpath import, docs link
bunx hmziq-brand find --need "modal" --need "tabs" --compact
bunx hmziq-brand show Rail --props               # props, parts, slots, types, and example
bunx hmziq-brand families --compact              # each family, its primitive and drivers
```

For posts, a changelog, an FAQ, cards, a hero, a section heading, a material or glass, `find` prints the pieces to use, marked `USE`, and their rule. `show` marks the pieces that are not the ones to use. The answers live in `choices` in `packages/brand-roster/families.json`.

For anything else `find` prints the top three matches (`--limit <n>`, `--with-props`) and auto-detects the project's framework from `AGENTS.md`, config files, or `package.json` (`--framework svelte|astro|all` overrides). `show` accepts multiple names, `--compact`, `--props`, `--section <name>`, and `--full`. Each command takes `--json` for minified JSON.

## Rules

| Rule                | Runs on      | Reports                                                                                                                                                          |
| ------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `colors`            | source       | A color typed in by hand instead of a theme token                                                                                                                |
| `motion`            | source       | Movement on hover, press or focus; feedback is color only                                                                                                        |
| `controls`          | source       | Pill radius on non-switch controls                                                                                                                               |
| `labels`            | source, HTML | Mono or spaced-out uppercase labels                                                                                                                              |
| `scale`             | source       | Spacing, type, weight, radius or shadow off the scale                                                                                                            |
| `scale-names`       | source       | Stock radius or shadow names instead of the roles                                                                                                                |
| `radius-nesting`    | source       | Nested radii that do not subtract their container's inset                                                                                                        |
| `classes`           | source       | Classes Tailwind generates nothing for; needs the site's stylesheet                                                                                              |
| `primitive-copy`    | source       | A copy of a kit family's primitive or banned vendored ui import                                                                                                  |
| `wrapper`           | source       | A component wrapping one kit component only to preset props (opt-in)                                                                                             |
| `grey-surface`      | source       | Hand-rolled padded rounded neutral box (opt-in)                                                                                                                  |
| `kit-shadow`        | source       | Local file shadowing a kit path configured in `kit`                                                                                                              |
| `sources`           | source       | Missing or disallowed source entries configured in `ban`                                                                                                         |
| `section-lede-prop` | source       | `lede` on `Section` or `SectionHead`                                                                                                                             |
| `split-heading`     | source       | A two-column grid with the heading on the left and only text, lists or cards on the right                                                                        |
| `hero-border`       | source       | A bottom border class on `HeroShell`                                                                                                                             |
| `comments`          | source       | Code comments (opt-in)                                                                                                                                           |
| `suppressions`      | source       | `eslint-disable`, `brand-check-ignore` and other ignore markers                                                                                                  |
| `literal-text`      | source       | Hard-coded user-facing text in templates (opt-in)                                                                                                                |
| `rtl`               | source       | Non-logical directional CSS utilities (opt-in)                                                                                                                   |
| `intl`              | source       | `Intl` or `.toLocale*` calls without an explicit locale (opt-in)                                                                                                 |
| `messages`          | source       | Paraglide barrel imports (`m`) instead of direct modules (opt-in)                                                                                                |
| `locale-links`      | source       | Internal links missing locale helpers (opt-in)                                                                                                                   |
| `above-h1`          | source, HTML | Text above a page's h1, outside header, nav and aside                                                                                                            |
| `footer-form`       | HTML         | A `<form>` inside `SiteFooter`                                                                                                                                   |
| `duplicate-lede`    | HTML         | Page repeating `<meta name="description">` in its lede                                                                                                           |
| `site-chrome`       | HTML         | Header links, button, maker, footer columns, variant or backdrop that differ from the home page, or a page (404 included) without the site header or footer      |
| `sticky-nav`        | HTML         | A site header that scrolls away                                                                                                                                  |
| `flat-mark`         | HTML         | A header or footer mark drawn flat when its family entry has a material, or with a material when the entry has none                                              |
| `section-lede`      | HTML         | A lede under a section heading; page intros and articles keep theirs                                                                                             |
| `gray-band`         | HTML         | A section with `band="gray"`                                                                                                                                     |
| `post-rows`         | HTML         | A post list drawn as `rows`, `list` or `archive`                                                                                                                 |
| `material-use`      | HTML         | A material with only text on it, text straight on a material, more than three surfaces besides the hero, more than two materials, or none of them the site's own |
| `glass-ground`      | HTML         | Glass on the plain page or inside other glass (a warning; `review` measures it in the browser)                                                                   |
| `unique-title`      | HTML         | Two indexable pages with the same `<title>`                                                                                                                      |
| `shared-og`         | HTML         | A page that uses the home page's social image                                                                                                                    |
| `empty-link`        | HTML         | A link or button with no accessible name                                                                                                                         |
| `missing-asset`     | HTML         | A same-site link, script or image that is not in the build or `_redirects`                                                                                       |
| `empty-search`      | HTML         | A docs search with an empty list, or with no built index                                                                                                         |
| `link-slash`        | HTML         | A same-site link whose trailing slash differs from the linked page's canonical path (a warning)                                                                  |

`comments` allows `// why: …` lines, `/* why: … */` blocks in CSS, HTML,
Astro and Svelte, `/// <reference>` lines, `/** @deprecated */` on an export,
JSDoc `@type` in `.js`, `.mjs`, `.cjs` files and a bin's shebang. `suppressions` allows
`@ts-expect-error` with a description, like the oxlint preset.

## brand.config.ts

One config for the whole repo. The checker walks up from the file or folder it
checks to the nearest `brand.config.ts`, `.js`, `.mjs` or `.json`, then
to a `package.json` with a `"brand"` key, and stops at the git root. Paths
are relative to the config's folder, and unknown keys are errors.

```ts
import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  theme: "apps/web/src/styles/palette.css",
  scopes: [
    {
      name: "web",
      paths: ["apps/web/src"],
      html: "apps/web/dist",
      stylesheet: "apps/web/src/styles/global.css",
      profile: "core",
      exempt: { colors: ["apps/web/src/components/og/**"] },
    },
    {
      name: "repo",
      paths: ["apps/api/src", "packages", "scripts"],
      rules: ["suppressions"],
      enable: ["comments"],
    },
  ],
});
```

| Key                   |                                                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `since`               | A git revision: `comments` and `suppressions` report only what is new since it                                        |
| `scopes[].since`      | The same, for one scope; falls back to the top-level `since`                                                          |
| `theme`               | A palette file, or several. Exempt from `colors`, and what `contrast` measures                                        |
| `scopes[].name`       | Shown in the output                                                                                                   |
| `scopes[].paths`      | Required. The source folders and files the scope covers                                                               |
| `scopes[].html`       | The built pages for the HTML rules; `check` warns when the folder is missing                                          |
| `scopes[].stylesheet` | The Tailwind entry stylesheet, for `classes`                                                                          |
| `scopes[].defines`    | More files to read class and variable definitions from, for `classes`                                                 |
| `scopes[].profile`    | `"hmziq"` (the default) or `"core"`                                                                                   |
| `scopes[].enable`     | Opt-in rules to add: `comments`, `literal-text`, `rtl`, `intl`, `messages`, `locale-links`, `wrapper`, `grey-surface` |
| `scopes[].rules`      | The exact rules, in place of the profile                                                                              |
| `scopes[].exempt`     | Globs per rule, or `"*"` for every rule; `!` re-includes                                                              |
| `scopes[].warn`       | Rules reported as warnings, not errors                                                                                |

`package.json` takes the same object under `"brand"`.

## Profiles

A scope without `rules` gets its profile's rules.

- `hmziq`, the default: every non-opt-in rule (`colors`, `motion`, `controls`,
  `labels`, `scale`, `scale-names`, `radius-nesting`, `classes`,
  `primitive-copy`, `suppressions`, `kit-shadow`, `sources`,
  `section-lede-prop`, `split-heading`, `hero-border`, `above-h1`, `footer-form`, `duplicate-lede`, `site-chrome`, `sticky-nav`, `flat-mark`, `section-lede`, `gray-band`, `post-rows`, `material-use`, `glass-ground`, `unique-title`, `shared-og`, `empty-link`, `missing-asset`, `empty-search`, `link-slash`).
- `core`: `colors`, `motion`, `above-h1`, `classes`, `primitive-copy` and
  `suppressions`. Sites with their own spacing and type scale, or their own UI
  primitives, use it.

Opt-in rules are in neither profile: turn them on with `enable`. `rules` replaces the profile entirely.
When a profile brings `classes` but the scope has no `stylesheet`,
`classes` is skipped with a notice; when `rules` names it, the missing
stylesheet is an error.

## Presets

| Export                   | What                                                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.`                      | `defineConfig`, `checkSource`, `checkHtml`, `loadConfig`, `findConfig`, `resolveScopes`, `profiles`, the rule lists and their types                                            |
| `./oxlint`               | The base oxlint rules, plain ESM with `**/` globs so they work at any depth                                                                                                    |
| `./oxlint/type-aware`    | Rules that need type information; install `oxlint-tsgolint`                                                                                                                    |
| `./oxlint/server`        | Turns `no-console` off in `**/src/**`, for APIs, workers and tools; `serverOverride(globs)` does it for chosen folders                                                         |
| `./oxfmt.json`           | The shared oxfmt config                                                                                                                                                        |
| `./tsconfig.strict.json` | Strictness flags only: `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax` |

oxlint's `.oxlintrc.json` `extends` takes only relative paths, so extend the
preset from `oxlint.config.ts`, or run `hmziq-brand lint`, which does it for
you:

```ts
import { defineConfig } from "oxlint";
import base from "@hmziqrs/brand-check/oxlint";
import typeAware from "@hmziqrs/brand-check/oxlint/type-aware";

export default defineConfig({ extends: [base, typeAware] });
```

Backends, workers and CLIs log to the console. A whole repo of them extends
`./oxlint/server` after the base; a monorepo adds `serverOverride` for the
folders that need it and keeps `no-console` in the UI:

```ts
import { defineConfig } from "oxlint";
import base from "@hmziqrs/brand-check/oxlint";
import { serverOverride } from "@hmziqrs/brand-check/oxlint/server";

export default defineConfig({
  extends: [base],
  overrides: [serverOverride(["apps/api/src/**", "workers/*/src/**"])],
});
```

The tsconfig overlay sets no `module`, `target`, `lib` or `jsx`, so it
goes after the framework's own base:

```json
{ "extends": ["astro/tsconfigs/strict", "@hmziqrs/brand-check/tsconfig.strict.json"] }
```

Versioned with `@hmziqrs/brand-core`, `@hmziqrs/brand-textures`, `@hmziqrs/brand-astro` and
`@hmziqrs/brand-svelte` as one fixed group.

Free for personal projects with a visible credit. Commercial use, or no credit, needs a paid license. See [LICENSE](./LICENSE).
