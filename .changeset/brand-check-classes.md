---
"@hmziq/brand-check": patch
---

Feature: `brand check` has a `classes` rule: it compiles every class against the site's own Tailwind (`--stylesheet`, `brand.check.stylesheet`, or `src/styles/app.css` by default) and fails on the ones Tailwind drops without a word (`rounded-huge`, `shadow-soft`, `text-brand-blue`, `hovr:bg-muted`) and on `var(--x)` in a class when nothing declares `--x`. `scale` closes `font-*`, `rounded-*` and `shadow-*` on the brand's names (`font-serif`, `rounded-blob` and `shadow-card` fail) and checks CSS `font-weight` (theme weights only) and `font-size` (no px, rem or vw). `colors` also fails on CSS color functions and named colors in `.css`, `<style>` and `style="…"` (outside `@media print`), on named colors in utilities (`fill-[red]`) and on `"rgb(…)"` strings.
