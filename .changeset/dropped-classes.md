---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Fix: classes Tailwind silently dropped now render. The Astro kit maps `--color-sidebar-outline`, so the Starwind sidebar's `ring-sidebar-outline` focus rings show; the Svelte collection toolbar's search field focuses with `border-ring ring-ring/50` (the outline color is Astro-only); NavigationMenu's viewport grows from `origin-top` (`origin-top-center` is no Tailwind class). Core's prose and live carousel CSS and the Svelte typeset use the theme weights (`var(--font-weight-medium)`, `-semibold`), so they take light mode's heavier step like `font-medium` does.
