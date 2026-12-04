---
"@hmziq/brand-astro": patch
---

Fix: the dev server writes `sources.css` again when another Astro process (a test run or `astro check` on the same app) clears the integration's codegen folder, so pages stop failing with a missing-file error.
