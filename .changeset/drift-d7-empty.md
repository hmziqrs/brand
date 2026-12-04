---
"@hmziq/brand-core": minor
"@hmziq/brand-svelte": minor
"@hmziq/brand-astro": minor
---

Breaking: Svelte `ThemeToggle` names its button with `label`, like the Astro one. Its default is the site's `theme.toggle` ("Dark mode") in both modes, where it used to be "Switch to light" or "Switch to dark" by mode. `toLight` and `toDark` still work as deprecated props and keep the per-mode names.

Migrate:
- Pass `toLight` and `toDark` to keep the per-mode names, or pass `label` for one static name.

Feature: Svelte `ProviderButtons` marks the picked provider, swaps its icon for a spinner and fades the others, like the Astro one.

Feature: Svelte `PasswordInput` takes `value` as bindable data, and its eye icon now matches the Astro one: Eye while the password is hidden. Astro `PasswordInput` takes `value` as its starting value.

Feature: Svelte `HeroLede`, `HeroActions`, `HeroNotes`, `HeroNote`, `EmptyNote`, `Kicker` and `Questions` take the root element's HTML attributes, and each root has the same `data-slot` as its Astro twin.

Feature: Svelte `ThemeToggle` takes the button's HTML attributes, and Astro `ProviderButtons` types its providers with the shared `AuthProvider` data.
