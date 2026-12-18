# Brand kit architecture plan: primitives and drivers, a shadcn-style docs site, agent-native guardrails

- **Repo:** `/Users/hmziq/brand` at `5aab52a7` plus the uncommitted working tree (docs blocks, the untracked `.storybook/catalog/`).
- **Audited:** `packages/brand-roster/pieces.json` (359 pieces), both barrels (`packages/brand-svelte/src/lib/index.ts`, `packages/brand-astro/src/index.ts`), `packages/brand-core/src/props/*`, `.storybook/*`, `scripts/check-*.ts`, `packages/brand-check/src/rules/*`, `.github/workflows/ci.yml`, `apps/site`, `apps/site-deploy`, `boilerplates/astro-app`.
- **Scope of this pass:** plan only. No repository file was changed.
- **Relation to existing plans:** `I18N_PLAN.md` still owns text, locale and RTL; `IMPROVEMENT_PLAN.md` owns slots, `...rest` and stress layout. This plan owns family consolidation, the docs site, the Storybook exit and the agent layer. Every new primitive meets both older plans' standards in the same change: `labels` prop, brand messages, logical classes, `data-slot`, `...rest`.

---

## 1. Executive summary and target numbers

### 1.1 What the audit found

1. **The same visual is built many times, and the copies have drifted.**
   - The rail item class string (`-ms-px flex items-center gap-3 border-s border-transparent py-2 ps-4 … aria-[current]:border-primary`) is pasted into `components/rail-nav.svelte`, `blocks/content/docs-sidebar.svelte` and their Astro twins.
   - The gliding active stroke has **two separate implementations**:
     - `docs-sidebar.svelte`/`.astro` measure x, y and height and handle RTL.
     - `post-contents.svelte`/`.astro` measure `offsetTop` and height only, with no RTL handling.
   - The tab strip look exists in six places: `Segmented`, `LineTabs` (bits-ui), `PageTabs` (hand-rolled roving focus), `ui/tabs`, the code-block version switcher (hand-rolled `role="tab"`) and the release-notes kind tabs (also hand-rolled). The count pill already differs between them: `LineTabs` uses `rounded-full bg-foreground/8` and `PageTabs` uses `<Tag>`.
   - The copy row exists three times: `CommandBar` (`rounded-card ps-6`, labelled copy), `CommandBox` (`rounded-control ps-4`, icon copy) and `LinkBar` (`rounded-card ps-6`, url, labelled copy).
   - The pressed chip exists twice: `TopicChips` and the "open older" button in `release-filters.svelte` copy the same pill classes line for line.
2. **Thin wrappers and unused grey live widgets are listed as first-class pieces.**
   - Pure 1-line wrappers: `Toc` (RailNav with `data-slot="toc"`), `KindTag` (Tag with `KIND_TONE[kind]`), `LiveActivity` and `LiveNotification` (LiveWidget with a fixed `presentation`).
   - Near-wrappers with small adapter logic: `LiveDemo` (3-way switch in `<div data-slot="live-demo">`), `templates/live-pages.svelte` (8-line wrapper duplicating defaults), `CalmFooter` (maps legacy `{ href, label }` socials via `platformOf` and forwards 6 Astro slots to `SiteFooter variant="calm"`), and `ExperienceRail` (wraps `Timeline variant="axis"` in a 3-column grid + item template).
   - Per user decision, the entire grey live-widget cluster (`LiveWidget`, `LiveActivity`, `LiveNotification`, `LiveDemo`, `LivePages`) is removed; only the independent `LiveBentoCard` stays.
3. **An analytics gap exists today.** `firebase-analytics.ts:463` tracks `toc_click` only inside `[data-slot="toc"]`.
   - `PostContents` renders `<Toc>` for its `inline`, `left`/`right` and `float` variants, but `<RailNav>` (slot `rail-nav`) for `variant="rail"` (`post-contents.svelte:174`, `post-contents.astro:100`).
   - `DocsLayout` uses `variant="rail"` for its right-hand "On this page" rail, so **docs on-page clicks are not tracked**.
   - The Rail scroll-spy driver fixes this by default (see 2.1).
4. **Storybook is mostly a viewer, not a gate.**
   - It has 312 `.stories.svelte` files, 299 sidebar component pages and 1,022 stories. It is deployed to `brand.hmziq.rs/storybook/` by `apps/site-deploy`.
   - Only `check:parity` depends on it (`scripts/check-parity.ts:1` imports `rosterStories` from `.storybook/story-index.ts`).
   - The 70 `play` functions (in 39 files) and `packages/brand-svelte/scripts/axe.ts` (which crawls `:6007/index.json`) **run in no CI job and no `check` script**. No `addon-vitest` and no test-runner is installed.
   - `check:markup` and `check:visual` already work without Storybook: they use `markup-fixtures.json`, `scripts/markup/render-svelte.ts` and the dev servers.
   - So retiring Storybook loses nothing that is enforced today, and porting the play tests adds real coverage.
5. **The agent layer is half built.**
   - `@hmziqrs/brand-core/llms` (`llmsText`, `llmsSectionsFromIndex`) and `/twins` (`pageMarkdown`, `twinEntries`) already power `boilerplates/astro-app/src/pages/{llms.txt,llms-full.txt,[...slug].md,[...slug].txt}.ts`.
   - The roster already has a closed `job` enum (162 jobs) with `visual` and `sharedJobReason` text.
   - What's missing: a **primitive/driver layer** above the roster, docs endpoints for the kit itself, and checks that stop new duplicates.

### 1.2 Before and after

| Metric                             | Today                                   | After Phase 2                                                                                                                         | After Phase 4                                                                                                                    |
| ---------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Roster pieces                      | 359                                     | 359 entries: +5 primitives (Rail, TabStrip, CopyRow, Chip, ReadingShell), -5 `Live*` deleted, 13 aliases marked deprecated (346 live) | ≈330 (13 aliases deleted; Footer, Skeleton and EmptyState families folded)                                                       |
| Closed `job` values                | 162                                     | 160 (`app/live-widget` and `app/live-pages` removed with `Live*`), plus a new closed `family` enum (13 families)                      | 160                                                                                                                              |
| Storybook sidebar pages            | 299 (1,022 stories)                     | 299 (kept frozen)                                                                                                                     | **0** (Storybook deleted)                                                                                                        |
| Docs component pages               | 0                                       | **59** (4 Foundations + 55 Components; `live-widget` dropped)                                                                         | 59                                                                                                                               |
| Blocks wall entries                | 0                                       | **101** roster blocks (`LivePages` dropped) + 10 app templates                                                                        | 92 roster entries (91 blocks + SystemOverview) + 10 app templates; footers 14 to 7 and PresetWall and RingPresets moved to parts |
| Internal or undocumented           | n/a                                     | 17 (setup, tools, brand-guide fragments); BrandDocs folded into Introduction prose                                                    | same                                                                                                                             |
| Retired pieces (aliases + `Live*`) | 18 (13 wrappers/duplicates + 5 `Live*`) | 13 deprecated aliases (5 `Live*` deleted)                                                                                             | 0 of the 13 aliases and 5 `Live*` (all 18 deleted); ButtonLink and UsageMeter stay deprecated pending a decision                 |
| Rail-stroke implementations        | 2 marker scripts × 2 kits               | 1 (`brand-core/rail.ts`)                                                                                                              | 1                                                                                                                                |
| Tab-strip implementations          | 6                                       | 1 primitive with 2 variants and 3 drivers                                                                                             | 1 shared driver, plus 2 documented exceptions (2.2)                                                                              |
| Interaction tests that gate CI     | 0 (70 play fns run nowhere)             | 0                                                                                                                                     | 70 or more Vitest browser tests in `bun run check`                                                                               |
| a11y check that gates CI           | none                                    | none                                                                                                                                  | axe over every docs demo in `check:a11y`                                                                                         |

---

## 2. Visual primitive and behavior driver matrix

**Rule:** a _primitive_ owns the markup, classes and `data-slot`. A _driver_ owns state: which item is current, how it changes, and which ARIA attribute says so. A _recipe_ is a documented composition with no file of its own. A domain component may exist only if it adds real structure (a layout, several primitives, data shaping), never just a preset prop.

Shared pieces go in `packages/brand-core`:

- `src/recipes.ts` gets the class recipes (`rail`, `railItem`, `tabStrip.segmented`, `tabStrip.line`, `copyRow`, `chip`).
- New driver modules hold behaviour that both kits run: `src/rail.ts`, `src/tab-strip.ts`.
- Svelte calls them from `$effect`; Astro calls them from its `<script>`. That leaves one implementation per behaviour.

### 2.1 Rails (anchor family)

- **Primitive:** `Rail`, with exported parts `RailGroup` and `RailItem` for custom composition. Files: `components/rail.svelte` and `components/rail.astro`.
- **Props** (new `RailProps` in `brand-core/src/props/components.ts`, or a new `brand-core/src/props/navigation.ts` re-exported from `props.ts`):

```ts
export type RailDriver = "route" | "scrollspy" | "static";
export type RailItemData = TocItem & {
  href?: string;
  badge?: string;
  external?: boolean;
  children?: RailItemData[];
  itemAttrs?: Record<string, string>;
  linkAttrs?: Record<string, string>;
};
export type RailGroupData = { title?: string; badge?: string; collapsible?: boolean; items: RailItemData[] };
export type RailProps = {
  items?: readonly RailItemData[];
  groups?: readonly RailGroupData[];
  driver?: RailDriver;
  current?: string;
  numbered?: boolean;
  marker?: boolean;
  filter?: string;
  label?: string;
  "data-slot"?: string;
  labels?: Partial<RailLabels>;
};
```

- **Visual invariants:**
  - The list is `flex flex-col border-s`.
  - Each item uses `-ms-px border-s border-transparent ps-4` and is active through `aria-[current]:border-primary aria-[current]:text-foreground`.
  - Depth 3 adds `ps-8 text-sm`. Nested groups use `ms-4 border-s`.
  - The gliding stroke is a `w-px bg-primary` span placed by `placeRailMarker()`, the RTL-aware version from `docs-sidebar`, and has `motion-reduce:transition-none`.
  - Badges use `Tag`; external links use `ArrowUpRight` plus sr-only text.
- **Drivers** (`brand-core/src/rail.ts`):
  - `route`: the current item comes from `current` (a slug or href) and is set as `aria-current="page"`. Groups that contain it open (`containsCurrent` ancestor highlight); the active link is scrolled into view on mount.
  - `scrollspy`: wraps the existing `scrollSpy(ids, onChange)` from `brand-core/src/scroll-spy.ts` and sets `aria-current="location"`. **`data-slot` defaults to `"toc"`**, which keeps the `toc_click` contract. Supports optional initial active selection (for `FaqPage`, since `scrollSpy` does not fire on mount), `MutationObserver`/re-bind when items are hidden by live search filtering (`FaqPage`), and an `onChange` callback + preserved `data-rail-label` span so `PostContents`'s `float` pill stays in sync without attaching a second `scrollSpy` listener.
  - `static`: the parent passes `current` and the rail does no tracking. This replaces today's `RailNav kind="location"` call sites.
- **Additional `Rail` / `RailGroup` / `RailItem` requirements** (so `DocsSidebar` and `DocsNav` actually shrink to thin compositions):
  - 3 row templates: link + sibling toggle button, non-link parent toggle button (`!href && children`), and static `<span>`.
  - Group-level `badge` (`<Tag>`), `data-expand-label`/`data-collapse-label`, `itemAttrs`/`linkAttrs`, `after` slot/snippet, empty-search state, `data-pagefind-ignore` passthrough, and multi-group `<nav>`-relative RTL marker with `offsetParent` guard + `rAF` `data-glide` gating.
  - Note: `DocsSidebarProps`'s `homeHref`, `versions`, and `persistenceKey` are currently unused (`_homeHref`, `_versions`, `_persistenceKey`) in both kits (mobile toggle lives in `DocsLayout`/`DocsReference`); keep them accepted for compatibility.
- **Merges and deletions:**

| Today                                   | Becomes                                                                                                                              |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `RailNav` (`components/rail-nav.*`)     | `Rail driver="static"`. Its file is deleted; the `RailNav` export stays a deprecated alias for one minor release                     |
| `Toc` (`components/toc.*`, 1 line)      | `Rail driver="scrollspy"` (slot `toc`). Deleted                                                                                      |
| `DocsNav` (`blocks/content/docs-nav.*`) | `Rail groups driver="route" filter={query}`. Deleted; `DocsReference` composes Rail                                                  |
| `DocsSidebar`                           | Stays a **block**: Rail with `collapsible` groups, `marker`, versions and the mobile toggle. Its 2 × 180 lines drop to about 40 each |
| `PostContents`                          | Stays a **block** for placement (`inline                                                                                             | float | left | right | rail`) and the progress ring. Its rail and marker code (about 60 lines per kit) is deleted and every variant renders `Rail driver="scrollspy"` |
| FAQ topics rail in `faq-page.*:83`      | `Rail driver="scrollspy" data-slot="faq-topics"`. The FAQ's own scroll-spy code is deleted                                           |

- **Invariant tests:**
  1. A markup fixture asserts `[data-slot="toc"]` on every scroll-spy rail rendered by `PostContents` (all 5 variants) and `DocsLayout`.
  2. A `brand-core` unit test asserts `placeRailMarker` in RTL.
  3. A `firebase-analytics` test asserts that a click on a docs right-rail link enqueues `toc_click`.
- **Decision for the user:** should the FAQ topic rail also report `toc_click`? Switching its slot to `toc` would start counting it. The default keeps `faq-topics`, so no tracking changes without a yes.

### 2.2 Tab strips

- **Primitive:** `TabStrip` (`components/tab-strip.{svelte,astro}`).
- **Props:** `variant: "segmented" | "line"`, `driver: "panel" | "route" | "pressed"`, `items: { value; label; href?; count?; icon? }[]`, `value`, `onValueChange` (Svelte also takes `onvaluechange`, the name the events registry uses), `label`, `sticky?`, `labels`.
- **Visual invariants:**
  - `segmented` uses `inline-flex h-9 rounded-control border p-1`; items are `rounded-control-inner px-3`, and the active item gets `bg-primary/10 text-foreground` (Phase 3 replaced `text-brand-ink`, which failed WCAG AA contrast in `check:a11y`).
  - `line` uses `flex gap-6 border-b`; items are `-mb-px border-b-2 border-transparent py-3`, and the active item gets `border-primary text-foreground`.
  - The count is always rendered by `<Tag>`. This removes the `bg-foreground/8` pill drift.
- **Drivers** (`brand-core/src/tab-strip.ts` holds the roving focus for `ArrowLeft`/`ArrowRight`/`Home`/`End`, RTL-aware, lifted from `page-tabs.svelte:onKeydown`):
  - `panel`: `role="tablist"` with `aria-selected` and panels. Each kit renders its own ARIA (Svelte from reactive state, Astro as static markup), and both share the key map `tabStripKey` plus `bindTabStrip` (Astro mounts it; Svelte calls `tabStripKey` from its own key handler). Panel ARIA is not delegated to `ui/tabs`.
  - `route`: `<nav><ul><a aria-current="page">`.
  - `pressed`: `role="group"` of `<button aria-pressed>`, for filters and one-of-N settings that have no panel.
- **Merges:**

| Today                                                                       | Becomes                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Segmented`                                                                 | `TabStrip variant="segmented" driver="pressed"`                                                                                                                                                                                                                                           |
| `LineTabs`                                                                  | `TabStrip variant="line" driver="panel"`                                                                                                                                                                                                                                                  |
| `PageTabs` (Svelte only)                                                    | `TabStrip variant="line" driver="route"`. Astro gains it for free                                                                                                                                                                                                                         |
| `ui/tabs` (stock)                                                           | Stays a stock primitive. It is documented as the `#tabs` section of the TabStrip page (Appendix A), not its own page. The `primitive-copy` guardrail rejects imports of `ui/tabs` or `starwind/tabs` outside `ui/`, `starwind/`, `tab-strip.*` and the listed docs demos and kit showcase |
| Code-block version switcher (`code-block.svelte:38`, `code-block.astro`)    | `TabStrip variant="segmented" driver="panel"`                                                                                                                                                                                                                                             |
| Release-notes kind tabs (`release-notes.svelte:130`, `release-notes.astro`) | Currently pill-style tabs without counts (`h-8 rounded-overlay-inner ... aria-selected:bg-foreground/8`); unify to `TabStrip variant="segmented" driver="panel"` (1:1 visual match) or intentionally upgrade to `variant="line"` with `count`                                             |
| `InstallBlock` package-manager switch                                       | Already `Segmented`, so it becomes `TabStrip segmented/pressed`                                                                                                                                                                                                                           |

- **Not merged:** `ToggleGroup` stays a form input (Choice page). `TopicChips` stays a separate primitive (2.4), because pills that wrap are a different visual. Two hand-rolled tablists also stay outside the primitive as documented exceptions: `groundwork-explorer.svelte` (a vertical list of views, which `TabStrip` has no orientation for) and the slide tabs in `promo-variants.astro` (an auto-advancing carousel with progress bars and prev/next controls, not a tab strip).

### 2.3 Copy and command rows

- **Primitive:** `CopyRow` (`components/copy-row.*`).
- **Props:** `value`, `kind: "command" | "url" | "text"` (`command` renders through `Command`, `url` strips `https://` and sets `dir="ltr"`), `size: "card" | "control"` (card: `rounded-card ps-6 py-2 pe-2`, or `py-3 pe-6` when `copy="none"`, with `rounded-card-inner` on `CopyButton`; control: `rounded-control ps-4 py-1 pe-1`, with `rounded-control-inner` on `CopyButton`), `width: "fit" | "wide"` (`fit` = `w-fit max-w-full` for `CommandBar`/`LinkBar`; `wide` = `max-w-[52rem]` for `CommandBox`), `copy: "label" | "icon" | "none"`, `labels` (allowing `brandkit_kit_share_copy` for `url` vs `brandkit_common_copy` for `command`), `onCopied`.
- **Driver:** clipboard. `CopyButton` keeps dispatching `BRAND_EVENTS.CopyButton`, so the analytics contract is unchanged.
- **Merges:**
  - `CommandBar` becomes `CopyRow kind="command" size="card" copy="label|none"`.
  - `CommandBox` becomes `CopyRow kind="command" size="control" copy="icon"`.
  - `LinkBar` becomes `CopyRow kind="url" size="card" copy="label"`.
  - Call sites to migrate: `install-block`, `product-hero`, `heat-footer`, `voxel-footer`, `share-bar`, `step-demo` (both boilerplates) and `apps/site/src/components/pieces-wall.astro`.
- **Kept internal:** `CopyButton` stays exported, because `code-block`, `channel-card`, `donate-address`, `error-state` and `detail-list` use it. It gets no sidebar page and is documented as a part on the CopyRow and CodeBlock pages. `Command` (the prompt syntax span) is treated the same way.

### 2.4 Tags, badges and chips

- **Primitive:** `Tag`. It gains `variant: "soft" | "solid" | "outline"`, which covers the `Badge` looks.
- **Tone maps live in core**, not in components: `KIND_TONE` (already in `@hmziqrs/brand-core/changelog`, drop the deprecated `kindTone` re-export in `blocks/content/types.ts:20`), plus a new `statusTone(status)` helper in `brand-core`.
- **Deletions and changes:**
  - `KindTag` (14 lines × 2) is deleted. The recipe is `<Tag tone={KIND_TONE[kind]} data-kind={kind}>{kind}{#if count !== undefined}{` ${count}`}{/if}</Tag>`, used in `release-head` and `release-notes` in both kits.
  - `Badge` (stock) stays inside `ui/` only. The guardrail bans it outside `ui/`, so its two current users (`apps/site/.../token-row.astro` and `kit/ui.astro`) switch to Tag.
- **Chip primitive:** `Chip`, a pressed pill (`h-8 rounded-full border px-3 aria-pressed:border-foreground`), extracted from `TopicChips` and `release-filters.svelte:48`. `TopicChips` becomes the single-select `ChipGroup` recipe; `FilterChip` (a multi-select popover) composes `Chip`.

### 2.5 Icons and marks

- **Icon:** `BrandIcon` gains `platform?: SocialPlatform`, absorbing `SocialIcon`'s `socialIcon()` resolution (logo, line icon or name). `SocialIcon` becomes a deprecated alias and is deleted in Phase 4. Its 15 call sites switch to `BrandIcon platform`. `IconTile` stays as the framed variant and is documented on the same page.
- **Marks:** `Wordmark`, `Mark`, `FitWordmark`, `DotName`, `PixelName` and `DitherName` are documented on **one** "Logo" page with each look as a section. None gets its own page. Today those 6 marks are split across 5 Storybook pages under "Primitives/Brand marks" (with `BrandIcon`, `MaterialText`, and `ResolveTitle` making 8 total).
- **Rule:** an icon, a single glyph or a single mark is never a docs page or a roster `family`. It is a variant row on the Icon or Logo page.

### 2.6 Reading and app layouts

- **Primitive:** `ReadingShell` (`blocks/content/reading-shell.*`), extracted from `docs-layout.svelte`'s grid.
  - Columns: `start` (optional route rail, sticky `top-(--docs-top)`, mobile disclosure button with `PanelLeft`), `main` (`article` with `max-w-[46rem]`) and `end` (optional scroll-spy rail, `hidden lg:block`, mobile `<details>` contents).
  - It owns the print stylesheet and the `data-pagefind-ignore` placement.
- **Consumers:**

| Block                     | start                                                                                       | end                                                                                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DocsLayout`              | `DocsSidebar` (Rail route)                                                                  | `PostContents variant="rail"` (Rail scrollspy, slot `toc`)                                                                                                                                         |
| `DocsReference`           | Rail route with filter                                                                      | Rail scrollspy                                                                                                                                                                                     |
| `PostArticle`             | (none) or `PostContents left` (the column stays reserved so the header keeps the rail grid) | `PostContents` in its rail form when the consumer picks the right side (`contentsSide="right"`; the `right` variant itself only shows from `xl`), or the consumer `aside` slot (`data-post-aside`) |
| `LegalDocument`           | (none)                                                                                      | `PostContents` (sticky rail at `lg`; below 60rem the same contents render inline above the body through `mobileEnd`)                                                                               |
| `FaqPage`                 | Rail scrollspy (`faq-topics`)                                                               | (none)                                                                                                                                                                                             |
| New docs site (section 3) | Rail route over the IA                                                                      | Rail scrollspy over each page's sections                                                                                                                                                           |

- **Decisions (V07):** the table records what the kits render. `DocsReference` and `DocsLayout` end rails are `hidden lg:block`, so both pass `mobileEnd` (`mobile-end` in Astro) with the current page's level-2 headings as an inline `PostContents`, keeping them reachable below 60rem.
- **App layout:** `AppShell` plus `Sidebar` (stock) stays separate. It is a different visual (an icon-collapsible app panel), not a reading rail.

### 2.7 Live family (removed per user decision)

- **Deleted completely:** `LiveWidget`, `LiveActivity`, `LiveNotification`, `LiveDemo`, `LivePages` (`blocks/live/live-pages.*` and `templates/live-pages.svelte`), `packages/brand-core/src/live.ts`, `packages/brand-core/src/live-pages.ts`, and `packages/brand-core/test/live.test.ts`, along with the `/live*` boilerplate showcase routes and the single decorative `LiveDemo` tile in `apps/site/src/components/pieces-wall.astro`. (None of the 5 `Live*` components is exported from the root barrels.)
- **Kept independent:** `LiveBentoCard`. It runs a different engine (`live-carousel`, scene presets) and is a different visual (a scene carousel with glass controls). It is documented on the Carousel page.

### 2.8 Further families (Phase 4, decided per family after measuring)

| Family       | Today                                                                                                                                                                                                                                                                                | Candidate                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Footers      | `SiteFooter`, `CalmFooter` (maps legacy `{ href, label }` socials via `platformOf` and forwards 6 Astro slots), and 6 footers that are each `FooterShell` + one backdrop field + the same 4 footer parts (`Dot`, `Glyph`, `Hatch`, `Heat`, `Material`, `Voxel`; 56 to 76 lines each) | `SiteFooter backdrop="none                                                                                             | dot                                                  | glyph | hatch | heat | material | voxel"`. Move optional `platformOf`fallback into`SiteFooter`(or migrate`{ href, label }`callers), mark`CalmFooter` `role: deprecated` in Phase 2, delete in Phase 4 |
| Skeletons    | `Skeleton` + 6 shaped blocks (`Text`, `Table`, `Stats`, `Details`, `Settings`, `TableSkeletonRows`)                                                                                                                                                                                  | `Skeleton` + `shape` recipes. Keep blocks only where the layout is non-trivial (`SkeletonSettings`, 92 lines)          |
| Empty states | `EmptyState`, `EmptyNote` (Marker + p), `NoResults` (EmptyState + messages), `Empty` (stock)                                                                                                                                                                                         | `EmptyState` with `size="inline                                                                                        | block"`. `NoResults` stays as a recipe with messages |
| Timeline     | `Timeline`, `ReleaseTimeline`, `ExperienceRail` (wrapper)                                                                                                                                                                                                                            | `ExperienceRail` becomes a `role: deprecated` alias in Phase 2 (recipe: `Timeline variant="axis"`), deleted in Phase 4 |

### 2.9 Grey-surface anti-pattern

79 non-`ui/` Svelte files (86 including stories) use `bg-muted`, `bg-secondary` or `bg-foreground/{5,8,10}`. Most are legitimate, such as hover rows in `command-palette` and `docs-search`. The ones that act as **ad-hoc card fills** get a new `grey-surface` lint rule (4.4). A rounded container with a neutral fill and no `Card`, `Glass` or `OutlineCard` primitive is flagged. Phase 3 sweeps the existing hits: run the rule in report mode, fix the real ones, and allow-list the rest by path, with no inline suppressions.

---

## 3. Shadcn-style docs and Blocks site

### 3.1 Recommendation: dogfood in `apps/site` (Astro) with Svelte islands

**Chosen:** `apps/site` gains `/docs/**` and `/blocks/**`. These pages are built **with the kit's own `ReadingShell`, `Rail`, `TabStrip`, `CopyRow` and `CodeBlock`**.

- Astro previews render the Astro twin server-side.
- Svelte previews render as `@astrojs/svelte` islands (`client:visible`) imported from `@hmziqrs/brand-svelte` (the `dist` that `ensure-built` produces).

Why this option:

1. **It dogfoods the kit.** The docs site's sidebar is the Rail route driver, and its "On this page" is the Rail scroll-spy driver. Any regression shows on brand.hmziq.rs.
2. **Infrastructure already exists.**
   - `apps/site` is already Astro, static, i18n-wired (`project.inlang`, the `brandkit_*` messages are compiled into `apps/site/src/paraglide`) and deployed by `apps/site-deploy`.
   - `brand-core/llms` and `/twins` already produce `llms.txt` and `.md` twins for Astro sites.
   - `DocsLayout` (`packages/brand-astro/src/blocks/content/docs-layout.astro`) and the `pagefind` integration (`packages/brand-astro/integration/pagefind.ts`) already exist in `brand-astro`; `apps/site` needs `bun add -d pagefind` **and** `search: true` in `brand(...)` (`apps/site/astro.config.ts`) so `runPagefind` does not short-circuit.
3. **One deploy target.** `/storybook/` is replaced in place on the same domain.
4. **Both frameworks on one page.** A dedicated SvelteKit or Svecodocs app could not render the Astro twins at all, and the Astro kit is half the product. `boilerplates/astro-app/src/pages/kit/index.astro` already says its gallery "stands in for the Svelte kit's Storybook, which doesn't support Astro components".

**Phase 0 spike (half a day), with fallback.** `apps/site/astro.config.ts` already runs `brand()`, which registers `brandI18n()` and sets both `vite.ssr.noExternal` and `vite.environments.prerender.resolve.noExternal` (Astro 7 + Vite 8 static builds execute `environments.prerender`, and Vite 8 does **not** copy `ssr.noExternal` into `prerender`). Do **not** register `brandI18n()` a second time; extend **both** `vite.ssr.noExternal` and `vite.environments.prerender.resolve.noExternal` with `["@hmziqrs/brand-svelte", "bits-ui", "svelte-sonner", "mode-watcher"]`, add `@astrojs/svelte` + `svelte` (plus `svelte.config.js` with `vitePreprocess()` if needed for TS demos), add `app/{locale}.json` and `auth/{locale}.json` packs to `apps/site/project.inlang/settings.json` (115 `brandkit_{app,auth}_*` messages are currently missing from `apps/site/src/paraglide`), and add `@source` for `@hmziqrs/brand-svelte/dist` + `@import "@hmziqrs/brand-svelte/styles/variants.css"` (not `kit.css`) in `apps/site/src/styles/app.css`. Test importing `LineTabs` from the `@hmziqrs/brand-svelte` root barrel in both `astro dev` and `astro build` (to verify Rolldown doesn't choke on `FirebaseAnalytics`'s `$app/navigation` or uninstalled optional peers, and note `setBrandSite(...)` for Svelte islands that call `brandSite()`).

- For `/tools/*` (7 tweakers) and the 10 unrostered app templates (which are intentionally excluded from `@hmziqrs/brand-svelte`'s npm `exports`), either import them from workspace source via a Vite alias in `apps/site` or render them through the `boilerplates/svelte-app` preview route.
- If the island spike fails, add `boilerplates/svelte-app/src/routes/kit/preview/[demo]/+page.svelte` (currently only `visual/` exists there) and load Svelte previews in an `<iframe>` deployed under `/kit-svelte/`.
- Snippets, props, llms output and IA don't change in either case.

### 3.2 Routing

```
apps/site/src/pages/
  docs/index.astro                      Introduction: what the kit is, primitives vs blocks, how agents use it
  docs/install.astro                    Install (Astro / SvelteKit), from CopyRow + TabStrip
  docs/setup.astro                      SiteLayout, SiteHead, LocalizedHead, ThemeInit, TweaksInit, FirebaseAnalytics, BrandDevCheck
  docs/agents.astro                     llms.txt, registry.json, `hmziq-brand find`, the guardrails
  docs/foundations/[slug].astro         4 pages
  docs/components/[slug].astro          55 pages, generated from roster + demos
  docs/components/[slug].md.ts          agent twin per page (4.2)
  blocks/index.astro                    scrollable wall, filter chips by category
  blocks/[category].astro               heroes, footers, sections, pages, app, templates
  blocks/[category]/[block].astro       full-width single preview at 360/768/1280 (open in new tab)
  registry.json.ts                      the machine registry (4.1)
  llms.txt.ts, llms-full.txt.ts         kit llms (4.2)
  storybook/index.astro                 static client-side redirect for ?path=/story/<id> (3.7)
```

### 3.3 Component page anatomy (one per primitive, every state on one screen)

1. **Title and the roster `visual` line.** No kicker above h1, so `above-h1` passes.
2. **Live preview** in a `TabStrip variant="line" driver="panel"` (Preview | Svelte | Astro). The preview frame has an RTL toggle and a light/dark toggle (`TabStrip segmented/pressed`).
3. **Variants** stacked below in order. Each `h2` is one variant or driver (`#segmented`, `#line`, `#route-driver`…), each with its preview and snippet. The right-hand scroll-spy Rail lists them.
4. **Recipes:** named compositions, for example "Docs sidebar = Rail + groups + route driver".
5. **Replaces:** the deprecated names that resolve here (`Toc`, `RailNav`, `DocsNav`), so search and agents land on the right page.
6. **Props:** generated from the `props` type named in the roster (`RailProps`) by the TypeScript compiler API (`scripts/docs/props.ts`, written to `apps/site/src/data/props.json`). `check:docs` keeps it fresh.
7. **Invariants:** the `data-slot` values, the events and the analytics hooks, for example "`[data-slot=toc]` is read by `firebase-analytics`".

**Demo source of truth:** `apps/site/src/demos/<page>/<variant>.astro` and `<variant>.svelte`.

- The snippet shown on the page **is the demo file** (imported with `?raw`), so every snippet is typechecked by `astro check` and `svelte-check`.
- A Svelte-only piece (roster `decision: "App UI is Svelte-only…"`) has only `.svelte` and shows "Svelte only".

### 3.4 Sidebar IA: 59 pages covering every kept roster piece

Every one of the 335 roster pieces in `pieces.json` is accounted for: 226 to a docs page (as the primitive, a variant section, a recipe or a deprecated alias), 92 to the Blocks wall, and 17 to Setup, Tools or brand-guide prose. The 5 removed names (`LiveWidget`, `LiveActivity`, `LiveNotification`, `LiveDemo`, `LivePages`) are no longer in `pieces.json`. This was checked by script against `pieces.json` with no gaps and no duplicates. The full mapping is in Appendix A. Sidebar groups, in order:

- **Getting started (4):** Introduction · Install · Setup · Agents
- **Foundations (4):** Color · Typography · Spacing, radius & shadow · Materials
- **Brand (4):** Logo · Icon · Brand art · Backdrop
- **Actions & inputs (11):** Button · Input · Field · Choice · Select · Date picker · Slider · Chip · Search · File drop · Preferences
- **Navigation (8):** Rail · Tab strip · Menu · Nav bar · Breadcrumb · Pagination · Pager · Sidebar
- **Code (3):** Copy row · Code block · Terminal
- **Surfaces (13):** Card · Window · Tag · Avatar · Separator · Dialog · Popover · Disclosure · Carousel · List row · Table · Chart · Layout
- **Feedback (7):** Notice · Toast · Progress · Skeleton · Empty state · Confirm · Stat
- **Content (9):** Heading · Prose · Timeline · Post meta · Comments · Notification list · Chat · Book · Forms

That makes 4 + 55 = **59 pages** under Foundations and Components, plus 4 getting-started guides. This is within the 40 to 70 target, and each page is a primitive, not a domain wrapper.

### 3.5 Blocks wall (`/blocks`)

It is one long page of full-width previews grouped by category, with a sticky `ChipGroup` filter (Chip primitive) and "open single" links.

- **Heroes (9)** · **Footers (14 → 7 after 2.8)** · **Sections (27)** · **Pages (31)** · **App (17)** · **Templates (1 roster, SystemOverview; PresetWall and RingPresets are parts on the Logo and Brand art pages; + 10 unrostered app templates in `src/lib/templates/`:** `groundwork-board`, `groundwork-explorer`, `hookline-delivery`, `openslot-booking`, `openslot-timezones`, `oxiwake-switch`, `parley-channels`, `parley-chat`, `sightline-dashboard`, `tunnel-share`**)**.
- Each block card shows a preview (both kits where twinned), the list of primitives it composes (from the import graph, 4.1), and a copy row with the registry install command (`registry:build` output `/r/<item>.json`).

### 3.6 Internal and not documented as components

- **Setup page:** `SiteLayout`, `SiteHead`, `LocalizedHead`, `ThemeInit`, `TweaksInit`, `FirebaseAnalytics`, `BrandDevCheck`.
- **Tools** (`/tools/*` in `apps/site`; dev aids, not kit docs): `LogoTweaker`, `LatticeTweaker`, `RingTweaker`, `ShaderStudio`, `CarbonTweaker`, `MaterialTextTweaker`, `TweaksPanel`. These are Svelte-only and already excluded from the npm `files` (`!dist/tweakers/**`).
- **Brand-guide fragments** folded into Introduction prose: `Icons`, `Signature`, `CustomComponents` (`BrandDocs` was removed from the roster).
- **Parts shown on a family page, with no page of their own:** `CopyButton` and `Command` (Copy row), `RailGroup` and `RailItem` (Rail), `Badge` (Tag), and the `ui/tabs` engine (the `#tabs` section of Tab strip).

### 3.7 Old Storybook links

`apps/site/src/lib/links.ts` (and `apps/site/src/lib/type-usage.ts:67,462-463,485`) builds `brand.hmziq.rs/storybook/?path=/story/<id>` URLs. Because `apps/site` is `output: "static"` and story IDs live in the query string (`?path=/story/<id>`), a server `[...path].ts` redirect cannot run here:

- Emit a static `apps/site/src/pages/storybook/index.astro` (compiling to `/storybook/index.html`) with a generated inline map from old story ID -> new `/docs/components/<slug>/#<anchor>` URL that calls `location.replace(...)` (fallback to `/docs/`).
- Update `links.ts` (`pieces`, `story()`), `type-usage.ts`, `pages/recipe/index.astro`, and `pages/404.astro` to point at `/docs/components/`, and remove the 10 `/storybook/*` cache rules in `apps/site/public/_headers`.

---

## 4. Agent-native design system spec

### 4.1 The registry: `packages/brand-roster/families.json` + `pieces.json`, compiled to `/registry.json`

**New file `families.json`** (with `families.schema.json`). This is hand-written intent, one entry per family:

```json
{
  "family": "rail",
  "primitive": "Rail",
  "parts": ["RailGroup", "RailItem"],
  "docs": "/docs/components/rail/",
  "props": "RailProps",
  "variants": { "numbered": "Two-digit index before each label", "marker": "Gliding active stroke" },
  "drivers": {
    "route": { "aria": "aria-current=page", "use": "Site or docs page tree; current = slug" },
    "scrollspy": { "aria": "aria-current=location", "slot": "toc", "use": "Sections of the current page" },
    "static": { "aria": "aria-current=location", "use": "Parent owns current" }
  },
  "recipes": [
    { "need": "Left docs sidebar", "compose": "DocsSidebar (Rail groups collapsible marker driver=route)" },
    { "need": "Right 'On this page'", "compose": "PostContents variant=rail (Rail driver=scrollspy, data-slot=toc)" },
    { "need": "Blog contents", "compose": "PostContents variant=inline|float|left|right" },
    { "need": "FAQ topic nav", "compose": "Rail driver=scrollspy data-slot=faq-topics" }
  ],
  "replaces": ["RailNav", "Toc", "DocsNav"],
  "invariants": [
    "[data-slot=toc] is read by brand-core/firebase-analytics toc_click",
    "RTL: marker placed from inline-start"
  ],
  "doNot": [
    "Write a new vertical link list with border-s",
    "Wrap Rail to preset one prop",
    "Copy the railItem class string"
  ],
  "classes": "recipes.rail / recipes.railItem"
}
```

The 14 families are: `rail`, `tab-strip`, `copy-row`, `tag`, `chip`, `icon`, `logo`, `reading-shell`, `card`, `notice`, `empty-state`, `skeleton`, `footer` and `timeline`. `timeline` was added in Phase 4 to hold the `ExperienceRail` recipe (`Timeline variant="axis"`), because recipes live in `families.json`. The rest of the kit maps through `job` and needs no family yet.

**Changes to `pieces.json`** (schema in `pieces.schema.json`):

- `family?`: a family id, from a closed enum that `check:parity` validates against `families.json`.
- `role`: `"primitive" | "part" | "recipe" | "block" | "template" | "internal" | "deprecated"` (required).
- `docs`: `"/docs/components/rail/#scrollspy"` or `"/blocks/pages/#docs-layout"` (required unless `role` is `internal`). This replaces `svelte` (the story id) in Phase 3.
- `replacedBy?`: required when `role` is `"deprecated"`, for example `"Rail driver=scrollspy"`.
- `composes`: **generated, not hand-written.** `scripts/generate-registry-manifest.ts` fills it using the existing graph walker in `scripts/registry-lib.ts` (`buildGraph` / `relativeImports`, already used by `scripts/generate-registries.ts`).

**Compiled artifact `/registry.json`** (from `apps/site/src/pages/registry.json.ts`; also written to `packages/brand-roster/dist/registry.json` and shipped inside `@hmziqrs/brand-check` so agents work offline):

`{ version, families[], pieces[{name, role, family, job, visual, docs, props, svelte: {import, file}, astro: {import, file}, composes[], replacedBy}], jobs[], antiPatterns[] }`

### 4.2 llms.txt and per-page markdown

- **`/llms.txt`** (built with the existing `llmsText()`):
  - Install.
  - "Before you build UI, run `bunx hmziq-brand find <need>`".
  - Then one line per family: `- [Rail](/docs/components/rail.md): vertical link rail; drivers route|scrollspy|static`.
  - Blocks by category.
  - The "Do NOT create" list.
- **`/llms-full.txt`:** every component `.md` concatenated, capped by a real character/token budget (~480k chars ≈ 120k tokens; note `LlmsFullOptions.limit` in `packages/brand-core/src/llms.ts` slices by entry count, not tokens, so add a `maxChars` option or enforce the budget directly).
- **`/docs/components/<slug>.md`** is generated from the same data as the HTML page, not hand-written. A typical page is 1.5k to 3k tokens:

```md
# Rail

Vertical link rail with a gliding active stroke. One primitive, three drivers.
Import: svelte `import { Rail } from "@hmziqrs/brand-svelte"` · astro `import Rail from "#brand/components/rail.astro"`

## Drivers

- route — page tree; aria-current=page …
- scrollspy — sections of this page; aria-current=location; data-slot="toc" (analytics) …

## Recipes

## Props (generated table)

## Snippets (svelte + astro, the demo files verbatim)

## Replaces: RailNav, Toc, DocsNav

## Do not
```

Decision: the `## Do not` section is family-only. Only the family recipes carry anti-pattern text, and the non-family component pages (button, input, dialog, table and the rest) get no per-page `## Do not`. The `Do NOT create` list in `llms.txt` still covers the anti-patterns across families. Every page, family or not, gets an `Import:` line for its first piece: the barrel import when a kit exports the piece there, otherwise the public subpath import that resolves through the package `exports` map, and `Svelte only` when the piece has no Astro twin.

### 4.3 CLI and skill ergonomics

- **New `hmziq-brand` subcommands** in `packages/brand-check/src/cli/`, registered next to `check`, `lint`, `fmt` and `i18n`:
  - `hmziq-brand find "<need>"`: fuzzy-matches `need`, `visual`, `job`, `replaces` and the names in the bundled `registry.json`, with no network. It prints the top 3 primitives, each with its driver, recipe, import line and docs URL, in under 1 s. Example: `find "toc"` prints `Rail driver=scrollspy (replaces Toc)`.
  - `hmziq-brand show <Name>`: prints that component's `.md` spec, the same text as the docs twin.
  - `hmziq-brand families`: one line per family.
  - All three support `--json` for tools.
- **`AGENTS.md` changes** (this repo; same style, each a single bullet):
  - "Before building UI run `bunx hmziq-brand find "<need>"`; compose the primitive and driver it names. Read `packages/brand-roster/families.json` before adding any piece."
  - "Never add a component that only presets another component's prop: add a recipe to `families.json` instead. `check:families` fails otherwise."
  - "Every new piece needs a `family` or `job`, a `role` and a `docs` anchor with demos in `apps/site/src/demos/`."
- **Skills:** `skills/brand-migrate/SKILL.md` §4 gains the `find`/`show` step. `hmziq-brand init` writes the same three bullets into consumer `AGENTS.md` files. A new file gets all three. An existing file gets only the bullets it lacks, appended without `--force`, and a second run changes nothing.

### 4.4 Guardrails in `packages/brand-check` and `scripts/`

| Check                                 | Where                                                                | Fails when                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wrapper` (new lint rule)             | `brand-check/src/rules/wrapper.ts`, kit scope                        | A `.svelte` or `.astro` component body renders exactly one kit component and adds only fixed props, `data-slot` or `class` (AST: a single root element that is a kit import, with no control flow beyond one `{#if}`). Allow-list: `role: "deprecated"` aliases until their removal release                                                              |
| `primitive-copy` (new)                | `brand-check/src/rules/classes.ts` extension, kit and consumer scope | A class list contains the signature of a family recipe, such as `border-s border-transparent` with `aria-[current]:border-primary`, `-mb-px border-b-2` with `border-primary`, or `rounded-full border` with `aria-pressed:border-foreground`, outside the family's own file. Message: "This is the Rail item. Compose `Rail` (`hmziq-brand show Rail`)" |
| `grey-surface` (new)                  | `brand-check/src/rules/classes.ts`                                   | A rounded container with `bg-muted`, `bg-secondary` or `bg-foreground/N` and a padding class, not inside `ui/` and not a `Card`, `Glass` or `OutlineCard`                                                                                                                                                                                                |
| `kit-shadow` (exists, `rules/kit.ts`) | consumer                                                             | Unchanged; it now also reads `families.json` names                                                                                                                                                                                                                                                                                                       |
| `check:families` (new script)         | `scripts/check-families.ts`                                          | A family has no primitive; a `replaces` name is still exported without `role: deprecated`; a non-internal piece has no `family` or `job`; two pieces share a `family` with `role: primitive`; a recipe names an unknown piece or driver                                                                                                                  |
| `check:parity` (rewritten)            | `scripts/check-parity.ts`                                            | Same twin rules as today, but story ids are replaced by `docs` anchors that must exist in `apps/site/src/demos/` with a `.svelte` and an `.astro` demo (unless Svelte-only)                                                                                                                                                                              |
| `check:docs` (new)                    | `scripts/check-docs.ts`                                              | `props.json` is stale; a docs page has a variant with no demo; `registry.json` or `llms.txt` doesn't match the generated output (same `--check` pattern as `check:registries`)                                                                                                                                                                           |
| `check:markup` (exists)               | `scripts/check-markup.ts`                                            | Unchanged, plus new fixtures for `Rail`, `TabStrip`, `CopyRow`, `Chip` and `ReadingShell` in every driver, including the `data-slot="toc"` assertion                                                                                                                                                                                                     |

The job enum stays closed. A new `job` value requires editing `pieces.schema.json`, which the review sees.

---

## 5. Phased execution plan

Every phase ends with `bun run lint` after each edit and `bun run check` before it is called done. Commits stay small, one family per commit. The `code-comments` skill applies (no comments). The `antislop-copy` skill applies to every docs page string.

### Phase 0: spike and scaffolding (½ to 1 day)

- Add `@astrojs/svelte`, `svelte`, and `pagefind` to `apps/site/package.json` (`bun add`). In `apps/site/astro.config.ts`, set `search: true` on `brand(...)`, keep `brand()` as the single owner of `brandI18n()`, and extend **both** `vite.ssr.noExternal` and `vite.environments.prerender.resolve.noExternal` with `@hmziqrs/brand-svelte`, `bits-ui`, `svelte-sonner`, and `mode-watcher`. Add `app` and `auth` packs to `apps/site/project.inlang/settings.json`, and add `@source` for `@hmziqrs/brand-svelte/dist` + `@import "@hmziqrs/brand-svelte/styles/variants.css"` in `apps/site/src/styles/app.css`.
- Render one bits-ui-backed Svelte dist component (`LineTabs`) imported from the `@hmziqrs/brand-svelte` root barrel as an island on a scratch page (satisfying `above-h1` and `labels`) in both `astro dev` and `astro build`. If it fails, take the iframe fallback (3.1).
- Add `families.json` and its schema with the `rail` entry only. Add `role`, `family`, `docs` and `replacedBy` to `pieces.schema.json` as optional fields. They become required in Phase 3.
- **Exit:** `bun run check` is green.

### Phase 1: vertical slice (Rail + 5 docs pages), about 3 to 4 days

1. **Core:**
   - `packages/brand-core/src/rail.ts`: `placeRailMarker` (the RTL-aware version from `docs-sidebar`), `railCurrent` for the route driver, and `railSpy` over `scrollSpy`.
   - `recipes.ts`: add `rail`, `railItem`, `railGroup` and `railNested`.
   - `props/navigation.ts`: `RailProps` and the related types, re-exported from `props.ts`.
   - Unit tests in `packages/brand-core/test/rail.test.ts`: LTR/RTL marker math, and the scroll-spy line at 30%.
2. **Kits:**
   - New `components/rail.svelte`, `components/rail.astro`, plus the parts.
   - Rewrite `components/rail-nav.*` and `components/toc.*` as deprecated aliases that render `Rail`, with `role: deprecated` in the roster.
   - Refactor `blocks/content/docs-sidebar.*`, `blocks/content/post-contents.*` (delete both marker scripts), `blocks/content/docs-nav.*` (becomes an alias) and the FAQ rail in `faq-page.*` to use Rail.
   - Barrels: export `Rail`, `RailGroup` and `RailItem` from `packages/brand-svelte/src/lib/index.ts` and `packages/brand-astro/src/index.ts`.
   - Run `bun run registry:generate`.
3. **Fixtures:** add `Rail` (×3 drivers) to `markup-fixtures.json`, plus a `PostContents` rail-variant assertion for `data-slot="toc"`. Add a `firebase-analytics` test for `toc_click` from the docs rail (in `packages/brand-core/test`).
4. **Shell:** extract `ReadingShell` from `docs-layout.*` (preserving `DocsLayout`'s exact `14rem`/`12rem` `md:`/`lg:` grid, `data-pagefind-*`, and `@media print` rules), and make `DocsLayout` compose it, with no visual change. Add a `ReadingShell` fixture and verify `check:visual ReadingShell` stays under `VISUAL_MAX_RATIO` (note `DocsLayout` itself is marked `"skip"` in `markup-fixtures.json` due to `$app/navigation` in `FirebaseAnalytics`).
5. **Docs site, first 5 pages** in `apps/site`:
   - `/docs/` (Introduction)
   - `/docs/components/rail/`
   - `/docs/components/tab-strip/` (documents today's `Segmented`, `LineTabs` and `PageTabs` as the three driver sections; the merge lands in Phase 2)
   - `/docs/components/copy-row/` (same approach)
   - `/docs/components/tag/`

   Build them with `ReadingShell` + `DocsSidebar` + `PostContents`, `demos/`, `scripts/docs/props.ts`, the `.md` twins, `/registry.json` (rail family only) and `/llms.txt`. Storybook stays deployed beside them.

6. **CLI:** `hmziq-brand find` and `show`, reading the bundled registry (`packages/brand-check/src/cli/find.ts`, `show.ts`), with tests in `packages/brand-check/test`.
7. **Guardrail:** `primitive-copy`, rail signature only. It must pass on the tree after step 2, which proves the old copies are gone.
8. **AGENTS.md:** add the `find` bullet.

- **Exit:** `bun run check` is green; brand.hmziq.rs/docs/ shows 5 pages; `bunx hmziq-brand find "on this page"` prints `Rail driver=scrollspy`; Storybook is untouched.

### Phase 2: the remaining families and the full docs site (about 2 weeks)

- Families in this order, one PR each with the same steps as Phase 1:
  1. `TabStrip` (Segmented, LineTabs, PageTabs, the code-block switcher, the release-notes kinds)
  2. `CopyRow`
  3. `Tag` (variant) + `KIND_TONE` / `statusTone` + delete `KindTag`
  4. `Chip`
  5. `BrandIcon platform`
  6. Remove the grey live-widget cluster (`LiveWidget`, `LiveActivity`, `LiveNotification`, `LiveDemo`, `LivePages`, `brand-core/src/live*.ts`, boilerplate `/live*` routes, and the single `pieces-wall.astro` tile); keep `LiveBentoCard` independent.
  7. `CalmFooter` and `ExperienceRail` become recipes
- Each deleted name stays a `role: deprecated` alias until Phase 4.
- Write the other 55 docs pages from Appendix A, plus `Install`, `/blocks`, `Setup`, `Agents`, and `Tools`.
- Add the `wrapper`, `grey-surface` (report mode), `check:families` and `check:docs` checks to `bun run check`.
- Add the `/storybook/` redirect map (still served beside the real Storybook) and switch `links.ts` to `/docs/`.
- **Exit:** `bun run check` is green; every non-internal roster piece has a working `docs` anchor.

### Phase 3: move the gates off Storybook (about 1 week)

- **`check:parity`:** drop the `rosterStories` import (`scripts/check-parity.ts:1,105,230,246`), update `scripts/parity-roster.ts` (`RE_STORY` / `isSvelteStory`), and validate `docs` anchors against `apps/site/src/demos/`. Make `role`, `docs` and `family`-or-`job` required in `pieces.schema.json`, and drop the `svelte` story-id field and the `storyId` def.
- **Interaction tests:**
  - Add Vitest browser mode to `packages/brand-svelte`: `vitest`, `@vitest/browser` with the `playwright` provider, `vitest-browser-svelte`, and `vitest.config.ts` reusing `vite.config.ts`.
  - Port the 70 `play` functions from the 39 files (listed in Appendix B) to `src/lib/**/<name>.test.ts`, each rendering a kit harness in `packages/brand-svelte/test/` that mirrors the matching `apps/site/src/demos` Svelte file. The package does not import from `apps/site`.
  - `files` already excludes `dist/**/*.test.*`.
  - Add `bun run --filter @hmziqrs/brand-svelte test` to the root `test` script.
- **a11y:**
  - Replace `packages/brand-svelte/scripts/axe.ts` with `scripts/check-a11y.ts`. It builds `apps/site`, serves `dist`, and runs axe (Playwright) over every `/docs/components/*` and `/blocks/*/*` page in light, dark and `dir=rtl`.
  - Add it to `bun run check`. This gate is new, because axe gates nothing today.
- **`grey-surface`:** switch to error after the sweep.
- **Exit:** `bun run check` is green with Storybook not installed in the local test.

### Phase 4: delete Storybook and the aliases (1 to 2 days)

- Delete `packages/brand-svelte/.storybook/` (including the untracked `catalog/`; carry its `areas` and `comparisonJobs` ideas into the docs IA first), all 312 `*.stories.svelte` files, `*.stories-data.ts`, `storybook-static/`, and the `storybook`/`build-storybook` scripts in the root and `brand-svelte` `package.json`.
- Remove the 5 `@storybook/*` and `storybook` devDeps (`bun remove`).
- Remove the `stories` filters in `scripts/generate-registries.ts:83,96,245` and `brand-check/src/rules/kit.ts:10`, the `"styles/typeset.stories.svelte"` filter in `packages/brand-svelte/vite.config.ts:22`, the default `:6007` URL in `scripts/compare.ts:14`, the `/storybook/*` cache rules in `apps/site/public/_headers`, and residual Storybook references in `apps/site/src/lib/type-usage.ts`, `scripts/generator/new-project.ts`, `packages/brand-check/test/{cli,files}.test.ts`, `packages/brand-check/oxfmt.json`, `packages/brand-svelte/README.md`, `packages/brand-svelte/src/routes/+page.svelte`, and `boilerplates/astro-app/{package.json,src/pages/kit/index.astro}`.
- Remove the `!dist/**/*.stories.*`, `stories-data*` and `story-*` entries from `files`.
- **CI** (`.github/workflows/ci.yml:149-177,248`): remove the Storybook cache key, the `build:storybook` step and the `mv …/assets/storybook pages`. Pages takes `docs/` and `blocks/` from the site build instead. In `apps/site-deploy/package.json`, drop `build:storybook` and update `scripts/assemble.ts` and the description.
- Delete the deprecated aliases (`RailNav`, `Toc`, `DocsNav`, `Segmented`, `LineTabs`, `PageTabs`, `CommandBar`, `CommandBox`, `LinkBar`, `KindTag`, `SocialIcon`, `CalmFooter`, `ExperienceRail`) from both barrels and the roster. Update `exports.snapshot.txt` via `check:exports`.
- Write a CHANGELOG "Removed" entry with the replacement for each name. This is a breaking change, so it ships in the next minor while the kit is 0.x.
- Apply the 2.8 decisions on footers, skeletons and empty states after rendering each family in the docs site.
- **Exit:** `bun run check` is green; `rg -l storybook` returns only historical prose (`CHANGELOG.md`, `apps/site/src/content/locking-down-the-brand.md`, `apps/site/src/pages/stack`) and the static `/storybook/index.astro` redirect; the roster has about 330 pieces.

### Risks and mitigations

| Risk                                                                        | Mitigation                                                                                                              |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Svelte islands in Astro fail on `$paraglide` or bits-ui SSR                 | The Phase 0 spike, with the iframe fallback chosen before any page is written                                           |
| Deprecated aliases drift from their primitives                              | Aliases are one-line renders, which the `wrapper` rule allows only with `role: deprecated`; they are deleted in Phase 4 |
| `toc_click` volume jumps after Phase 1 (the docs rail starts reporting)     | Expected; this fixes the gap. Note it in CHANGELOG and annotate the analytics dashboard                                 |
| The visual diff on DocsSidebar or PostContents after the marker unification | `check:visual` at 360/768/1024/1280 in light and dark, plus an RTL fixture                                              |
| The `primitive-copy` signature rule gives false positives                   | Signatures are exact multi-class co-occurrences per family, tested against the post-Phase-2 tree with zero hits         |

---

## Appendix A: every roster piece mapped (checked: 335 of 335 pieces.json entries, no duplicates)

### Docs pages (59)

- `foundations/color`: Color
- `foundations/typography`: Typography, Typeset
- `foundations/spacing-radius-shadow`: Spacing, Radius, Shadow
- `foundations/materials`: Glass, MaterialCard, MaterialStage, MaterialText, ShaderMaterial, Scene
- `components/logo`: Wordmark, Mark, FitWordmark, DotName, PixelName, DitherName, PresetWall
- `components/icon`: BrandIcon, IconTile
- `components/brand-art`: Rings, CornerRings, BandArcs, HorizonRings, LineArt, Marker, RingPresets
- `components/backdrop`: MaterialWash, MaterialGrid, DiagonalHatch, RingField, SceneStage, DotField, HeatField, VoxelField, WashGlow
- `components/button`: Button, IconButton, ButtonLink, ButtonGroup
- `components/input`: Input, Textarea, InputGroup, PasswordInput, InputOtp
- `components/field`: Field, Label, FieldRow, SettingRow, AuthField, Form
- `components/choice`: Checkbox, Switch, Toggle, RadioGroup, ToggleGroup
- `components/select`: Select, Combobox
- `components/date-picker`: Calendar, DatePicker
- `components/slider`: Slider
- `components/chip`: Chip, TopicChips, FilterChip
- `components/search`: SearchBox, DocsSearch, UiCommand, CommandPalette, SearchModal
- `components/file-drop`: FileDrop
- `components/preferences`: ThemeToggle, LocaleSwitcher, LocaleSuggest
- `components/rail`: PostContents, DocsSidebar, Rail, RailGroup, RailItem
- `components/tab-strip`: TabStrip, Tabs
- `components/menu`: DropdownMenu, ContextMenu, RowActions, Menubar, NavigationMenu
- `components/nav-bar`: NavBar
- `components/breadcrumb`: Breadcrumb
- `components/pagination`: Pagination, TablePagination
- `components/pager`: PagerLink, DocsPager, BackLink
- `components/sidebar`: Sidebar
- `components/copy-row`: CopyRow, CopyButton, Command
- `components/code-block`: CodeBlock, CodeLines, InlineCode, Kbd
- `components/terminal`: TerminalWindow, TerminalBody, TerminalLine
- `components/card`: Card, OutlineCard, SurfaceTile, ProjectCard, ProviderCard, PersonCard, CatalogCard, PictureCard, ChannelCard
- `components/window`: WindowChrome, ProductWindow, DragWindow, AppMock
- `components/tag`: Tag, Badge
- `components/avatar`: Avatar
- `components/separator`: Separator, AuthDivider
- `components/dialog`: Dialog, AlertDialog, Sheet, Drawer, RecordSheet
- `components/popover`: Popover, HoverCard, Tooltip
- `components/disclosure`: Question, Questions, Collapsible, Accordion
- `components/carousel`: Carousel, Marquee, LiveBentoCard
- `components/list-row`: ListRow, Item
- `components/table`: Table, DataTable, AppTableFrame, TableRecipe, SortableHead, RowCheckbox, SelectAllCheckbox, TableStateRow, BulkActionBar
- `components/chart`: Chart, ProductVisuals
- `components/layout`: Container, AppPage, Section, SectionBlock, Bento, StatGrid, ScrollArea, ResizablePanelGroup, AspectRatio, ThemedImage, ReadingShell
- `components/notice`: Notice, Alert, Banner, Announcement, ConsentBanner
- `components/toast`: Toaster, Sonner
- `components/progress`: Progress, RingGauge, SegmentedMeter, UsageMeter, StatusRing, Spinner
- `components/skeleton`: Skeleton, SkeletonSettings
- `components/empty-state`: EmptyState, NoResults, Empty, ErrorState, DataState, StatusPanel
- `components/confirm`: InlineConfirm, ConfirmAction
- `components/stat`: StatTile, StatCard, BigNumbers, MetricTrend, RollingNumber
- `components/heading`: SectionHead, PageIntro, AppPageHeader, PostHeader, DocsTitle, HeroTitle, AccentTitle, ResolveTitle, NumberedHeading
- `components/prose`: Prose, RichBlocks, DocsBlocks, SummaryBox, PullQuote, Bullets, CheckList, Checks
- `components/timeline`: Timeline, ReleaseTimeline
- `components/post-meta`: PostMeta, Byline, ShareBar
- `components/comments`: CommentList, CommentComposer, CommentThread
- `components/notification-list`: NotificationList
- `components/chat`: Bubble, Message, Attachment, UiMarker, MessageScroller, Questionnaire
- `components/book`: Book
- `components/forms`: ContactForm, NewsletterForm, Turnstile, FeedbackWidget

### Removed (5)

- `live-widget cluster (removed per user decision)`: LiveWidget, LiveActivity, LiveNotification, LiveDemo, LivePages

### Blocks wall (92 roster entries)

- `blocks/heroes`: HeroShell, Hero, ProductHero, BrandHero, PersonalHero, HeroLede, HeroActions, HeroNotes, HeroNote
- `blocks/footers` (7 after the 2.8 fold): FooterShell, SiteFooter, FooterColumns, FooterFamily, FooterSocials, FooterBrand, FooterBottom
- `blocks/sections`: CtaPanel, GlassBand, NewsletterBand, PictureGrid, PictureSection, SurfaceBento, ProjectsSection, CatalogSection, StepCards, FlowSteps, StepsSection, BookSteps, Testimonials, CommitmentCards, ReleaseLoop, InstallBlock, FaqSection, ContactChannels, CryptoDonate, TopicCards, ReleasePicture, ReleaseHead, ReleaseNotes, PastReleases, ReleaseFilters, CollectionToolbar, SortMenu
- `blocks/pages`: PricingPage, PricingCard, PricingCompare, AboutPage, AboutEssay, ContactPage, ContactDirect, LegalSection, LegalPage, LegalDocument, FaqDocument, FaqPage, NotFoundPage, CvPage, ServicesPage, InstallPage, DownloadPage, ProviderPage, ProjectDetail, ProjectIndex, ProjectRows, PostList, MagazineIndex, BlogIndex, PostCard, PostArticle, ReleaseDesk, ReleaseTimelinePage, DocsReference, DocsLayout, SitePage
- `blocks/app`: AppShell, WorkspaceSwitcher, UserMenu, SettingsBlock, SettingsFooter, FormFooter, FormActions, SettingsSection, AuthLayout, SignInForm, SignUpForm, ForgotPasswordForm, ResetPasswordForm, VerifyEmail, ProviderButtons, DetailList, DetailSection
- `blocks/templates`: SystemOverview

### Internal (17)

- `setup (one guide page, not components)`: SiteLayout, SiteHead, LocalizedHead, ThemeInit, TweaksInit, FirebaseAnalytics, BrandDevCheck
- `tools (apps/site /tools, not kit docs)`: LogoTweaker, LatticeTweaker, RingTweaker, ShaderStudio, CarbonTweaker, MaterialTextTweaker, TweaksPanel
- `brand guide (Introduction prose)`: Icons, Signature, CustomComponents (BrandDocs was removed from the roster)

## Appendix B: the 39 story files with play functions (70 plays) to port in Phase 3

- `blocks/app/actions/actions.stories.svelte`
- `blocks/app/auth/password-input.stories.svelte`
- `blocks/app/shell/app-shell.stories.svelte`
- `blocks/app/states/data-state.stories.svelte`
- `blocks/app/states/error-state.stories.svelte`
- `styles/typeset.stories.svelte`
- `ui/accordion/accordion.stories.svelte`
- `ui/alert-dialog/alert-dialog.stories.svelte`
- `ui/attachment/attachment.stories.svelte`
- `ui/bubble/bubble.stories.svelte`
- `ui/calendar/calendar.stories.svelte`
- `ui/carousel/carousel.stories.svelte`
- `ui/checkbox/checkbox.stories.svelte`
- `ui/collapsible/collapsible.stories.svelte`
- `ui/command/command.stories.svelte`
- `ui/context-menu/context-menu.stories.svelte`
- `ui/date-picker/date-picker.stories.svelte`
- `ui/dialog/dialog.stories.svelte`
- `ui/drawer/drawer.stories.svelte`
- `ui/dropdown-menu/dropdown-menu.stories.svelte`
- `ui/form/form-action.stories.svelte`
- `ui/form/form.stories.svelte`
- `ui/hover-card/hover-card.stories.svelte`
- `ui/input-otp/input-otp.stories.svelte`
- `ui/input/input.stories.svelte`
- `ui/marker/marker.stories.svelte`
- `ui/menubar/menubar.stories.svelte`
- `ui/message-scroller/message-scroller.stories.svelte`
- `ui/message/message.stories.svelte`
- `ui/popover/popover.stories.svelte`
- `ui/questionnaire/questionnaire.stories.svelte`
- `ui/radio-group/radio-group.stories.svelte`
- `ui/select/select.stories.svelte`
- `ui/sheet/sheet.stories.svelte`
- `ui/sidebar/sidebar.stories.svelte`
- `ui/sonner/sonner.stories.svelte`
- `ui/switch/switch.stories.svelte`
- `ui/tabs/tabs.stories.svelte`
- `ui/tooltip/tooltip.stories.svelte`

## Appendix C: the commands that produced the numbers

- Roster: `pieces.json` has 359 pieces (brand 115, site 54, content 67, app 123), 162 distinct `job` values, 13 `pattern` pieces and 0 `pending`.
- Storybook: `packages/brand-svelte/storybook-static/index.json` has 299 titles and 1,022 stories; `find … -name '*.stories.svelte'` finds 312 files; `rg -c '\bplay(=\{|:)'` gives 70 plays in 39 files.
- Gates: `rg storybook scripts/ packages/brand-check/src` finds only `check-parity.ts` (story ids) and two filename filters. `package.json` and `ci.yml` have no `check:a11y`, `test-storybook` or `addon-vitest`.
- Analytics: `firebase-analytics.ts:463` reads `closest("[data-slot='toc']")`; `post-contents.svelte:174` and `post-contents.astro:100` use `<RailNav>` for `variant="rail"`.
