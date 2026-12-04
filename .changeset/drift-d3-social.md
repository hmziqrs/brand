---
"@hmziq/brand-svelte": minor
---

Breaking: Svelte `SiteFooter` reads the site config's `footer.variant` and `socials` when a prop is not given, like the Astro one. Svelte `FooterSocials` falls back to the site's socials when given neither `socials` nor `links`. The columns, simple and minimal footers take the Astro layout.

Migrate:
- To keep the old footer, pass `variant="columns"` to `<SiteFooter>`, or set `footer.variant` in the site config.
- To hide the site's socials in a footer, pass `socials={[]}` to `<SiteFooter>` or `<FooterSocials>`.
