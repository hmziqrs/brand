---
"@hmziq/brand-core": minor
"@hmziq/brand-check": minor
"@hmziq/brand-svelte": minor
"@hmziq/brand-astro": minor
---

Breaking: one closed token set. Type is 13 styles (text-xs, -sm, -code, -base, -body, -lg, -lede, -xl, -section, -headline, -title, -figure, -display), each with its own line height and letter spacing; weights are font-normal, -medium, -semibold. Corners are five roles (rounded-button, -control, -card, -overlay, -pill, plus -none). Shadows are shadow-none, -raised, -overlay. Spacing is the steps 0 1 2 3 4 6 8 12 16 24 32. theme.css aliases the old radius and shadow names so stock shadcn-svelte and Starwind files render on the roles. brand check's `scale` rule fails on everything else; the new `scale-names` rule fails on the old radius and shadow names outside stock libraries.

Migrate:
- Run `bun vendor/brand/scripts/codemods/token-roles.ts --root src` (add `--dry` first), then work through its review list.
- Type: text-2xl → text-xl, text-3xl/4xl → text-section, text-5xl → text-title (numbers: text-figure); text-base leading-relaxed → text-body, text-lg leading-relaxed → text-lede, mono code blocks → text-code; drop every leading-* (except leading-none) and tracking-*; font-bold → font-semibold, font-light → font-normal.
- Radius: rounded/xs/sm/md/lg → rounded-control (buttons rounded-button), xl/2xl/3xl → rounded-card (dialogs and menus rounded-overlay), 4xl → rounded-pill.
- Shadow: xs/sm/bare → shadow-raised, md/lg/xl/2xl and custom depth → shadow-overlay; hairline shadows become border or ring.
- Spacing: 5→6, 7→8, 9→8, 10→12, 11→12, 14→16, 18→16, 20→24, 28→32, 36/40/48→32; padding takes no px.
- Copy-mode sites: re-add the kit from the registry and review the diff. Starwind sites delete `--radius-xs` from their adapter.
