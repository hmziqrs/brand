# @hmziq/brand-check

The hmziq brand rules as a check, for source files and for built pages. The
kit's own gates (`bun run check:colors`, `check:motion`, `check:labels`, `check:scale`,
`check:classes`, all chained by `bun run lint`) run these rules on the kit, and sites run them on their own code with the
`brand` command. The rules themselves are in [BRAND.md](../../BRAND.md).

## Rules

| Rule | Runs on | Fails on |
| --- | --- | --- |
| `colors` | `.ts`, `.tsx`, `.css`, `.astro`, `.svelte` | A color that isn't a theme token: hex, `bg-white`, a numbered Tailwind palette (`bg-green-500`), a color typed into a utility (`fill-[red]`, `bg-[oklch(…)]`) or a string (`"rgb(1 2 3)"`), and in CSS (`.css`, `<style>`, `style="…"`) any color function with literal channels or named color (`color: red`, `--x: oklch(…)`). `@media print` blocks may use black and white |
| `motion` | the same | Anything that moves on hover, press or focus (`hover:-translate-y-1`, `active:scale-95`, transforms in `:hover` CSS). Feedback is color only |
| `labels` | the same, and built HTML | A mono or spaced-out uppercase label (`uppercase` with `font-mono` or wide `tracking-*`). Use `type.label`, `type.kicker` or `type.small` from `@hmziq/brand-core/recipes` |
| `scale` | `.ts`, `.tsx`, `.css`, `.astro`, `.svelte` | Anything off the closed token set, in class lists (comments skipped): spacing off the steps `0 1 2 3 4 6 8 12 16 24 32` (`p-5`, `gap-10`), half steps (`p-1.5`, `size-3.5`), px/rem spacing (`gap-[18px]`), padding `px`; text off the 13 styles (`text-2xl`, `text-[13px]`, `text-[clamp(…)]`), any `leading-*` but `leading-none`, any `tracking-*`; `font-*` other than `font-normal`, `-medium`, `-semibold`, `-sans`, `-heading`, `-mono`; bare `rounded`, custom radii (`rounded-[6px]`) and any `rounded-*` off the roles; any `shadow-*` but `shadow-none`, `-raised`, `-overlay`; and raw CSS `border-radius`/`box-shadow` off the roles, `font-weight` other than `var(--font-weight-normal\|medium\|semibold)`, and px/rem/vw `font-size`. em, cqw, pt and % geometry, positioning offsets and layout widths pass |
| `scale-names` | the same | The stock radius and shadow names (`rounded-sm` … `rounded-4xl`, `shadow`, `shadow-xs` … `shadow-2xl`). `theme.css` maps them onto the roles, so stock libraries may keep them (exempt their folders); kit and site code writes `rounded-button`, `-control`, `-card`, `-overlay`, `-pill` and `shadow-raised`, `-overlay` |
| `classes` | the same, given the site's Tailwind stylesheet | A class Tailwind v4 drops without a word: its utility exists but its value doesn't (`rounded-huge`, `shadow-soft`, `text-brand-blue`, `border-bogus`) or its variant doesn't (`hovr:bg-muted`), and `var(--x)`/`(--x)` in a class when nothing declares `--x`. Compiles each class against the site's own design system, so theme tokens and `@utility` classes pass; classes a stylesheet defines pass |
| `above-h1` | built HTML | Visible text before the page's `h1` (a kicker, a label, a facts line, a back link). The header and nav don't count |

## CLI

```sh
bunx brand check                                  # source rules on ./src, HTML rules on ./dist when it holds pages
bunx brand check src components --html dist       # explicit paths and pages
bunx brand check --rules labels,above-h1          # only these rules
bunx brand check --warn labels                    # report a rule as a warning, not an error
bunx brand check --no-html --format json          # source only, as JSON
bunx brand check --stylesheet src/styles/app.css  # the Tailwind entry the classes rule compiles against
```

Exit code 1 when any finding is an error, 2 on bad arguments.

Inside the brand repo, without installing: `bun packages/brand-check/bin/brand.js check <paths>`.

## Exceptions

- A comment with `brand-check-ignore-next-line <rule>` skips that rule on the next line (all rules when none is named). Use it only where the brand allows the thing, for example a wordmark lockup drawn in tracked capitals.
- In HTML, `data-brand-allow="above-h1 labels"` on an element skips its subtree for those rules.
- Per site, in `package.json`:

  ```json
  { "brand": { "check": { "exempt": ["src/vendor/**"], "warn": ["labels"], "stylesheet": "src/styles/app.css" } } }
  ```

  `exempt` takes globs relative to the folder the command runs in; a later `!glob` takes files back in.
  `stylesheet` (default `src/styles/app.css`, `src/styles/global.css` or `src/app.css`) is the Tailwind entry the `classes` rule compiles against; without one the command skips `classes` and says so. Tailwind v4 (`@tailwindcss/vite` or `@tailwindcss/node`) must resolve from it.

## API

```ts
import { checkHtml, checkSource, isLabel } from "@hmziq/brand-check"

const findings = await checkSource(["src"], { rules: ["colors", "motion", "labels"], exempt: ["src/vendor/**"] })
const dropped = await checkSource(["src"], { rules: ["classes"], stylesheet: "src/styles/app.css" })
const pages = await checkHtml("dist", { rules: ["above-h1", "labels"] })
```

Each finding is `{ rule, file, line?, message, snippet, slot? }`; `slot` is the nearest `data-slot` around an HTML finding.

## With the Astro integration

`brand()` from `@hmziq/brand-astro/integration` runs the HTML rules after every build when this package is installed: `check: "warn"` (the default) logs the findings, `"error"` fails the build, `false` skips it. In dev, `SiteLayout` renders `BrandDevCheck`, which warns about the same things in the browser console. See [docs/integration.md](../../docs/integration.md).

Private for now: sites use it from the workspace or the brand submodule. The `brand` command starts with `#!/usr/bin/env bun`, so run it with bun.
