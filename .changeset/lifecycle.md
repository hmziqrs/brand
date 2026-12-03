---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Fix: kit scripts run once per page, with or without ClientRouter. `onPage(setup)` and `mountEach(selector, mount)` from `@hmziq/brand-core/page` set elements up on each page and clean them up before the next swap, and the kit's pieces (the legal and FAQ pages, docs, post contents, the release timeline, the auth forms and others) use them. In a site's own scripts, use them for element wiring, observers and timers, never `run(); document.addEventListener("astro:page-load", run)`.
