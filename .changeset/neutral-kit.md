---
"@hmziq/brand-core": minor
"@hmziq/brand-astro": minor
"@hmziq/brand-svelte": minor
---

Breaking: the kit ships with no owner identity. The site roster left core: `defineSite` no longer fills a name, maker line, family row, signature, copyright holder or icon pack from a built-in roster. Every default is neutral: the family row is empty (FooterFamily renders nothing without one), the signature is the site's wordmark, the copyright holder is the site's name, and core's icon pack is served only for a site whose own `family` lists its id. `SiteInput.id` is any string. `family`, `initiativeMaterials`, `materialForSymbol`, `SiteId` and `FamilyName` from `@hmziq/brand-core/family` stay for one release as deprecated re-exports of the hmziq preset. A roster id as `brand({ site })` or `brandSite({ site })` is deprecated and now reads the preset. Mark takes its default material from the site config's family. The Shiki theme is `brandCode` (theme name "brand"; `hmziqCode` stays, deprecated), the theme runtime publishes `window.__brandTheme`, shader recipe files are `brand-material-v2` (old files still load), NavBar's announcement key defaults to `<site id>-announce-dismissed`, the default scene seed is "brand", and the Svelte tweakers store under `brand-*` keys. ShareBar and the deprecated share-icons only credit an X handle from the site config. ContactDirect shows the author's mark from the config (`symbol` prop), none without one. LivePages takes a `wordmark` prop.

Migrate:
- hmziq's own sites: add `preset: hmziq` (from `@hmziq/brand-core/presets/hmziq`) to `defineSite({...})`. That brings back the family row ("More from hmziq"), each roster site's maker line, the `hmziq` signature, the copyright holder, the author and the socials, and the roster icon pack.
- Any other site: set what you want shown yourself: `family: { title, sites }`, `maker`, `signature`, `copyright.holder`, `author`, `socials`. Set `icons: { dir }` for your own pack, or keep yours in `public/`.
- Replace imports of `family` and `materialForSymbol` from `@hmziq/brand-core/family` with `hmziqSites` and `hmziqMaterial` from `@hmziq/brand-core/presets/hmziq`, or with `site.family.sites` and `familyMaterial()` from `@hmziq/brand-core/site`.
- Replace `brand({ site: "blog" })` with a site module: `export default defineSite({ preset: hmziq, id: "blog", url: "https://blog.hmziq.rs" })` and `brand({ site: "./src/site.ts" })`.
- Replace `hmziqCode` with `brandCode` and `theme: "hmziq"` with `theme: "brand"`; read `window.__brandTheme` instead of `window.__hmziqTheme`.
- Pass `<ContactDirect symbol="..">` or set `author.symbol` in the site config to keep the mark.
