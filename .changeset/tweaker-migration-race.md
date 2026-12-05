---
"@hmziq/brand-svelte": patch
---

Fix: tweakers keep their saved settings in step. Two tabs opened at once no longer save defaults over settings carried over from the old `hmziq-*` key, and a tweaker follows saves from other instances on the page and from other tabs instead of writing its stale copy back over them.
