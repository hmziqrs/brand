---
"@hmziq/brand-astro": minor
---

Breaking: the Astro kit has no app layer. The Astro kit is for content and marketing sites, so `blocks/app/**` is gone: the shell, account, actions, auth and auth layout, collection, details, metrics, settings, states and table blocks, with their `index.ts` exports. App UI lives in the Svelte kit only. The astro-app starter loses its `/app` demo, its app actions and the `/kit/app` gallery page.

Migrate:
- Build app, dashboard and auth screens with the Svelte kit (`@hmziq/brand-svelte`); the props contracts in `@hmziq/brand-core/props` are unchanged.
- Remove imports of `@hmziq/brand-astro/blocks/app/...` and of those blocks from the kit's index.
