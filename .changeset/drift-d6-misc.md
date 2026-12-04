---
"@hmziq/brand-core": minor
"@hmziq/brand-svelte": minor
"@hmziq/brand-astro": minor
---

Breaking: Svelte `ConsentBanner` keeps its choice in core's consent store (`storageKey` picks the key), stays hidden once a choice exists, and shows "Choose" only with more than one kind. Svelte `ErrorState` with `retry` and no `onRetry` stays busy until the page answers with a `retry-settle` event (`detail.ok`). Svelte `TopicCards` calls `onChange` with `all` when the picked topic is pressed again. A standalone `PricingCompare` (Astro or Svelte) no longer uses the fixed id `pricing-only`; each instance gets its own id, and `id` still sets it.

Migrate:
- A Svelte `ErrorState` with `retry` and no `onRetry` dispatches `retry`; answer it with `retry-settle` (`{ ok: true | false }`) from the page or a child, as the Astro kit does.
- Treat `onChange(all)` in Svelte `TopicCards` as "clear the filter".
- Pass `id` to a standalone `PricingCompare` to keep a fixed switch id. `PricingPage` already passes `${id}-only`.
- Astro `UserMenu` `onThemeChange` is deprecated; use `themeChoice`. The old name still works.

Feature: Svelte `ShareBar` takes `networks` (core's social order) and draws logos through a new Svelte `SocialIcon`, with LinkedIn written as its name, as the Astro one does. Svelte `TopicCards` takes `all`, Svelte `ReleaseTimelinePage` takes `bare`, Svelte `PricingPage` takes `id`, Svelte `ShaderMaterial` takes `posters`, and Svelte `BulkActionBar` takes `allIds`. Astro `ConfirmAction` takes `open`, Astro `SkeletonSettings` takes `description`, `orientation`, `control`, `footer` and a row array, and Astro `UserMenu` takes `themeChoice`. `ShareBarProps`, `PricingCardProps` (`tier`) and the other shared contracts now sit in core for both kits.
