---
"@hmziq/brand-check": patch
"@hmziq/brand-astro": patch
---

Feature: `@hmziq/brand-check`, the brand rules as a check. `brand check` runs the source rules (theme colors only, nothing moves on hover, no mono or spaced-out uppercase labels) on `src` and the HTML rules (nothing above a page's h1, labels) on built pages, with `--rules`, `--html`, `--warn` and `--format json`, `brand-check-ignore-next-line <rule>` comments and `data-brand-allow` attributes. The Astro integration runs the HTML rules on every build (`check: "warn"` by default, or `"error"` or `false`).
