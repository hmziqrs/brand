---
"@hmziq/brand-core": minor
"@hmziq/brand-svelte": minor
"@hmziq/brand-astro": minor
---

Breaking: Svelte `Prose` sets its text with core's `prose.css`, like Astro's: `size` (`compact` by default, `post`, `page`) and `copy` for the copy buttons on code blocks. Its old Tailwind type classes are gone. The Svelte post pieces take core's `PostItem` (`date` as a `DateInput`), `PostList` gains the `pictures` variant with `lead`, `columns`, `as` and `promote`, `PostHeader` gains `coverMode="band"`, `PostArticle` gains `header` and `newsletter`, and `PictureItem` takes both `summary`/`image` and `art`. Svelte exports `Section`, `BackLink`, `NewsletterBand` and `NewsletterForm`, as Astro does. `PictureCard` rounds its frame with `rounded-xl`, like Astro's.

Migrate:
- A Svelte `Prose` that held an article keeps the old size with `size="post"`; docs and legal text use `size="page"`.
- Svelte `PostHeader` and `PostArticle` now show the byline in the narrow header too, as Astro does; pass no new props for it.
