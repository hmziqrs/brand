---
"@hmziq/brand-core": minor
"@hmziq/brand-astro": minor
---

Breaking: one social registry. `@hmziq/brand-core/social` knows each platform's glyph, name and share link: a Simple Icons logo, a Lucide line icon (mail, feed, link), or the written name. LinkedIn is written out as a name, not drawn as a logo (BRAND.md icon rule, decision 1). The footer socials, Byline, ShareBar, ContactChannels (`platform`) and the new SocialIcon all read it. `share-icons.ts` is kept as a deprecated re-export, and its LinkedIn path stays only for sites that still draw it.

Migrate:
- Write socials as `{ platform: "github", href }`. `{ label, href }` items still work where they did, with the platform read from the label or the URL.
- Where you drew LinkedIn with `shareIcons.linkedin`, pass `platform: "linkedin"` and let the piece write the name.
- In ShareBar, pick networks with `networks={["x", "linkedin"]}`; `via` defaults to the site's X handle.
