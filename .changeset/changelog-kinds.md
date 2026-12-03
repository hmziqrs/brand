---
"@hmziq/brand-core": minor
"@hmziq/brand-astro": minor
---

Breaking: changelog kinds follow Keep a Changelog. `KIND_ORDER` is now Added, Changed, Deprecated, Removed, Fixed, Security, then Blog, CI, Tests and Features (Removed used to come after Fixed). `KIND_TONE` lives in `@hmziq/brand-core/changelog`, with Deprecated in warning and Security in info (decision 4); the kit's `kindTone` re-export is deprecated. ReleaseTimelinePage adds `bare` and `latest`, and versions are no longer set in mono.

Migrate:
- Code that sorts or indexes groups by position in `KIND_ORDER` re-reads the new order.
- Import `KIND_TONE` from `@hmziq/brand-core/changelog` instead of `kindTone` from the kit's `blocks/content/types.ts`.
