---
"@hmziq/brand-astro": minor
---

Breaking: `SiteLayout` and `SiteHead` are rewritten around the site config. SiteLayout renders the html element in the site's language, SiteHead (which runs the theme), NavBar with its theme toggle, `main` with a rhythm, SiteFooter and, in dev, BrandDevCheck. Its props are `head`, `path`, `rhythm` (`landing`, `page`, `flush`), `nav` and `footer` (props over the config, or `false`) and `theme`; slots are `head`, `banner`, `header`, `nav-end`, `footer` and `after`. SiteHead takes core's `HeadPage` (`canonical`, `type`, `published`, `noindex`, `image`, `xImage`, `feeds`, `structuredData`) with defaults from the config, writes every absolute URL on the config's origin, adds JSON-LD, the icon links and ThemeInit, and can render ClientRouter. `site`, `maker`, `layout` and `mainClassName` on SiteLayout, and `site`, `url` and a plain string `image` on SiteHead, still work for one release.

Migrate:
- `<SiteLayout site="x" maker="y" layout="page">` becomes `<SiteLayout rhythm="page" nav={{ maker: "y" }}>`; the wordmark comes from the config.
- Drop `mainClassName`; pick a `rhythm`, or `rhythm="flush"` and space the sections yourself.
- In `head`, replace `site: "<id>"` with nothing and `url:` with `canonical:` (or leave it out: the page's own URL is the default).
- Remove your own theme script and toggle: delete `<ThemeInit slot="head" />` and `<ThemeToggle slot="extra" />` and any inline `localStorage.getItem("theme")` script.
- A page with its own `<head>` renders `<SiteHead title=... />` there, which brings the theme runtime and the icons.
