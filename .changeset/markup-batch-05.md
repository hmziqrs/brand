---
"@hmziq/brand-svelte": patch
---

Fix: Svelte `ReleaseFilters` always renders its open-older button (hidden when there is nothing to open) and wraps search like Astro. Svelte `ReleaseNotes` folds the grouped and summary variants the way Astro does, with a hidden summary and toggle. Svelte `ReleaseTimelinePage` renders the release-latest line, the empty-search note and a Section wrapper like Astro. Svelte `ShareBar` labels its link bar with a `p` instead of an `h3`. Svelte `TopicCards` renders a hidden "Showing" label on every filter card and takes its tone, label and copy from the site, like Astro. Svelte `RichBlocks` drops the tracking from callout text to match Astro. Svelte `BookSteps` renders every step's book, line and tags (hidden except the picked step), like Astro.
