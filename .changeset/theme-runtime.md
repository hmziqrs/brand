---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Feature: one theme runtime for every site. `@hmziq/brand-core/theme` stores `"dark"`, `"light"` or `"system"` under `theme`, paints the page before it shows, keeps the mode through ClientRouter swaps, the back/forward cache, other tabs and system changes, and swaps the favicon and theme-color tags that opt in. `setTheme`, `toggleTheme`, `getTheme` and `onThemeChange` drive it from a page. The Astro kit adds `ThemeInit` (rendered by SiteHead) and `ThemeToggle` (rendered by NavBar), and UserMenu's theme choice goes through `setTheme`. A site's own theme script and toggle can go.
