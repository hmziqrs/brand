---
"@hmziq/brand-astro": minor
---

Breaking: NavBar and SiteFooter follow BRAND.md section 8 and read the site config. NavBar has no line under it and is `h-19` (it was `h-16` with `border-b`; decision 2: no compact variant), is always wide, shows the current page in the text color on desktop and in the phone menu, renders GitHub as a labelled outline button and a ThemeToggle (`toggle={false}` turns it off), and with `sticky` publishes `--nav-h` for offsets. Its slots are `start`, `end` and `menu`; `extra` still works and turns the built-in toggle off. SiteFooter merges the footers into one piece with `variant` `columns`, `calm` (the blog's), `simple` and `minimal`, plus `lede`, `columns`, `newsletter` (a config that submits, or `false`), `socials`, `family`, `signature` and the `intro`, `stage`, `legal` and `end` slots. `CalmFooter` is SiteFooter's calm variant. Footer column names use `type.label` and link tags are an orange Tag.

Migrate:
- NavBar: `site` becomes `wordmark`, drop `size`, move a theme toggle out of `slot="extra"` (the bar has one) and anything else to `slot="end"`. Links, cta and github default to the config.
- Anything sized to a 4rem header (`-mt-16 pt-16`, `top-16`, `calc(100svh-4rem)`) moves to 4.75rem (`-mt-19 pt-19`) or reads `var(--nav-h)` with a sticky NavBar.
- SiteFooter and CalmFooter: `site` becomes `wordmark`, `tagline` becomes `lede`, `github` and `x` become `socials={[{ platform: "github", href }, { platform: "x", href }]}`, `legal` becomes the `legal` slot, `more` becomes `family`, `newsletter` (true) becomes a `Newsletter` config, and drop `size`.
