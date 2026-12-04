---
"@hmziq/brand-svelte": minor
---

Breaking: the Svelte registry drops the `components`, `tweakers` and `showcase-blocks` items. NavBar, MaterialCard, MaterialStage, CommandPalette, Bento, RollingNumber, PersonCard, FileDrop, CommentThread, NotificationList, LineTabs, Checks, InstallBlock, the tweakers, the docs pages and SystemOverview ship as their own items instead of inside their folder's item. NavBar ships as `nav-bar` in both kits.

Migrate:
- Replace `components` with the items you use: `command-palette`, `comment-thread`, `file-drop`, `material-card`, `material-stage`, `nav-bar`, `notification-list`.
- Replace `tweakers` with `carbon-tweaker`, `lattice-tweaker`, `logo-tweaker`, `material-text-tweaker`, `ring-tweaker` or `shader-studio`.
- Replace `showcase-blocks` with `system-overview`, which now carries `trend-chart.svelte`.
