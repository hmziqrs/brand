---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Feature: `LegalDocument` takes `lede`, the paragraph under the title (the page's description; `doc.lede` stays the short version box), and core's `LegalDocument` type takes `preamble`, rich blocks after the short version and before section 1. With `id: ""` for bare section ids, `note` for the line under the title and `[links](href)` in the blocks, a site's privacy and terms pages render with LegalDocument alone.
