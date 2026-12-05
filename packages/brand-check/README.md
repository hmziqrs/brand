# @hmziq/brand-check

The hmziq brand rules as a check, for source files and for built pages. The
kit's own gates (`bun run check:colors`, `check:motion`, `check:labels`) run
these rules on the kit, and sites run them on their own code with the
`brand` command. The rules themselves are in [BRAND.md](../../BRAND.md).

## Rules

| Rule | Runs on | Fails on |
| --- | --- | --- |
| `colors` | `.ts`, `.tsx`, `.css`, `.astro`, `.svelte` | A color that isn't a theme token: hex, `bg-white`, a numbered Tailwind palette (`bg-green-500`) |
| `motion` | the same | Anything that moves on hover, press or focus (`hover:-translate-y-1`, `active:scale-95`, transforms in `:hover` CSS). Feedback is color only |
| `labels` | the same, and built HTML | A mono or spaced-out uppercase label (`uppercase` with `font-mono` or wide `tracking-*`). Use `type.label`, `type.kicker` or `type.small` from `@hmziq/brand-core/recipes` |
| `scale` | `.ts`, `.tsx`, `.css`, `.astro`, `.svelte` | Spacing off the 4px grid or text off the type scale: half steps (`p-1.5`, `-mt-0.5`, `size-3.5`), px/rem padding, margin or gap (`gap-[18px]`), px/rem text (`text-[13px]`). em, cqw and % geometry, positioning offsets and layout widths pass |
| `above-h1` | built HTML | Visible text before the page's `h1` (a kicker, a label, a facts line, a back link). The header and nav don't count |

## CLI

```sh
bunx brand check                                  # source rules on ./src, HTML rules on ./dist when it holds pages
bunx brand check src components --html dist       # explicit paths and pages
bunx brand check --rules labels,above-h1          # only these rules
bunx brand check --warn labels                    # report a rule as a warning, not an error
bunx brand check --no-html --format json          # source only, as JSON
```

Exit code 1 when any finding is an error, 2 on bad arguments.

Inside the brand repo, without installing: `bun packages/brand-check/bin/brand.js check <paths>`.

## Exceptions

- A comment with `brand-check-ignore-next-line <rule>` skips that rule on the next line (all rules when none is named). Use it only where the brand allows the thing, for example a wordmark lockup drawn in tracked capitals.
- In HTML, `data-brand-allow="above-h1 labels"` on an element skips its subtree for those rules.
- Per site, in `package.json`:

  ```json
  { "brand": { "check": { "exempt": ["src/vendor/**"], "warn": ["labels"] } } }
  ```

  `exempt` takes globs relative to the folder the command runs in; a later `!glob` takes files back in.

## API

```ts
import { checkHtml, checkSource, isLabel } from "@hmziq/brand-check"

const findings = await checkSource(["src"], { rules: ["colors", "motion", "labels"], exempt: ["src/vendor/**"] })
const pages = await checkHtml("dist", { rules: ["above-h1", "labels"] })
```

Each finding is `{ rule, file, line?, message, snippet, slot? }`; `slot` is the nearest `data-slot` around an HTML finding.

## With the Astro integration

`brand()` from `@hmziq/brand-astro/integration` runs the HTML rules after every build when this package is installed: `check: "warn"` (the default) logs the findings, `"error"` fails the build, `false` skips it. In dev, `SiteLayout` renders `BrandDevCheck`, which warns about the same things in the browser console. See [docs/integration.md](../../docs/integration.md).

Private for now: sites use it from the workspace or the brand submodule. The `brand` command starts with `#!/usr/bin/env bun`, so run it with bun.
