---
"@hmziq/brand-svelte": patch
"@hmziq/brand-astro": patch
---

Fix: the twins look the same in `bun run check:visual` (360 and 1280 px, light and dark). Svelte `Notice`, `SectionHead`, `PricingCompare`, `CollectionToolbar`, `RowCheckbox`, `SelectAllCheckbox`, `SkeletonDetails`, the auth forms, `ConfirmAction`, `PersonCard`, `Book`, `BookSteps`, `ReleaseDesk` and `CryptoDonate` take the Astro classes; Svelte `SiteHead` no longer nests `ThemeInit`'s head inside its own (a hydration crash), and `ReleaseDesk`, `ReleaseTimelinePage` and `ConsentBanner` no longer bind `undefined` into a child with a default (another hydration crash). Astro `LineTabs` and `CommentThread` take the Svelte classes they were ported from, `ReleaseTimelinePage` gets its section spacing back, `ResetPasswordForm` focuses its field on load like the other auth forms, `SignInForm` gets back the space before "Create one", and `BulkActionBar` keeps its rendered count when there are no rows. `FitWordmark` re-measures when the theme changes in both kits.
