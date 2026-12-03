# brand-astro

The hmziq brand kit for Astro. Starwind UI stock components with the brand's
changes, plus the brand pieces and blocks ported from the React design lab
(`apps/lab`, since deleted). Built on Starwind UI because the hmziq Astro
sites already use it. Part of [docs/kits.md](../../docs/kits.md) step 2.

Two ways in ([docs/integration.md](../../docs/integration.md) is the guide):

- **Package mode.** The site depends on `@hmziq/brand-astro` (a workspace
  package here, the brand repo as a git submodule in a site repo), maps
  `"#brand/*": "@hmziq/brand-astro/*"` in its `package.json` `imports`, and
  adds `brand({ site: "./src/site.ts" })` from `@hmziq/brand-astro/integration`.
  The package stays `private` until npm publishing gets the owner's sign-off.
- **Copy mode.** The site copies the kit in from the Astro registry
  (`/r/astro/`) into `src/components/brand`, maps `#brand/*` there, and owns
  the files from then on.

## Layout

```text
packages/brand-astro/
├── integration/                 brand(): the Astro integration (plain ESM + JSDoc, index.d.ts by hand)
├── src/
│   ├── starwind/                Starwind stock components, with the brand's changes
│   ├── components/              brand pieces (ported from apps/lab/src/components/brand)
│   ├── blocks/site/             site blocks, content pieces, Section, SitePage, SiteLayout, SiteHead
│   ├── blocks/sections/         the heroes (ProductHero, BrandHero, PersonalHero, AccentTitle), the footers and the feature sections
│   ├── blocks/content/          content-page blocks (content-blocks.md)
│   ├── blocks/app/              app blocks (app-blocks.md, phase 10)
│   ├── styles/index.css         the one entry a site imports: fonts, core theme, kit.css, class sources
│   ├── styles/kit.css           Starwind's stylesheet + the BRAND.md 3.1 adapter
│   ├── site.ts · paths.ts       the site config (served by the integration) and base helpers
│   └── types.ts · utils.ts      the shared types (`Root`, the vocabulary) and `cn`
├── starwind.config.json         which Starwind version each stock component came from
├── exports.snapshot.txt         the import surface `bun run check:exports` guards
└── package.json
```

`package.json` exports `./integration`, `./package.json` and `./*` (every
file under `src/`, mirrored). There is no `"."` barrel export. Inside the
kit, files import each other as `#brand/<path under src>` with the
extension (`#brand/utils.ts`, `#brand/blocks/site/container.astro`), through
the package's own `imports` map. Core is imported by its package exports
(`@hmziq/brand-core/<module>`).

The heroes' stages (`MaterialWash`, `MaterialGrid`, `DiagonalHatch`,
`RingField`, `SceneStage`) and parts (`ProductWindow`, `DotName`,
`ResolveTitle`) are in `components/`. The moving ones mount from a module
script through core's `mountEach` (found by `data-slot`, once per page,
torn down on `astro:before-swap`) and call the same `@hmziq/brand-core/motion/*`
functions as the Svelte kit. `MaterialGrid` swaps its material with the theme
by setting the inner `ShaderMaterial`'s `data-preset`, which that piece follows.

The footers (`MaterialFooter`, `DotFooter`, `GlyphFooter`, `HeatFooter`,
`VoxelFooter`, `HatchFooter`, `CalmFooter`) sit in `blocks/sections/` next to
the heroes; `SiteFooter` is in `components/` and takes a `stage` slot. Their
parts are in `components/`: `FooterColumns`, `FooterFamily`, `FooterSocials`
and the fields `PixelName`, `HeatField`, `FitWordmark`, `DitherName`,
`VoxelField` and `WashGlow`, which mount the same way as the hero fields.
The newsletter inputs take the Svelte kit's input size through classes on
Starwind's `Input` (h-9, px-2.5, text-sm from md).

The feature sections (`StepsSection`, `PictureSection`, `SurfaceBento`,
`ProjectsSection`, `CatalogSection`) and `SectionHead` and `GlassBand` sit in
`blocks/sections/`; their parts (`StepCards`, `FlowSteps`, `PictureCard`,
`PictureGrid`, `LineArt`, `SurfaceTile`, `AppMock`, `ProjectRows`,
`CatalogCard`, `StatTile`, `ReleaseLoop`) are in `components/`. Where the
Svelte kit takes a snippet per step, the Astro twin takes a named slot per
step: `demo-1`, `demo-2`, … for `StepCards` and `content-1`, … for
`FlowSteps`; the sections forward them. `LineArt` draws its server picture
from core's `lineArt()` and patches the same elements on pointer moves;
`FlowSteps` measures and draws its wires with core's `observeFlowWires()`;
`ReleaseLoop` runs core's loop and writes the stage into `data-*` attributes
that the classes read. Picking bubbles events, the Starwind way:
`catalog-pick` (a `CatalogCard`, with its id) and `picture-filter` (a
`PictureGrid` pill, with its group).

The blog pages (`MagazineIndex`, `PostArticle`, `BlogIndex`) and their parts
(`Byline`, `TopicCards`) sit in `blocks/content/`; `PictureCard` takes the
post's meta in a `head` slot, `PostHeader` a `wide` layout, `PostContents` a
`rail` and `PullQuote` an `oxide` card, as in the Svelte kit. What Svelte
renders again on a pick is rendered ahead of time here: `MagazineIndex`
renders the latest once per topic and shows one, and `PostList` with
`promote` renders every post as the featured card too, so `BlogIndex` can
feature the first post its search and topic leave. `TopicCards` bubble the
same `topic-change` event as `TopicChips`. `PostList`'s `rows` keep one
`held` `LineArt` per post in the floating preview, all following the list,
and show the one you point at. `SearchBox` takes the Svelte kit's input size
through classes on Starwind's input (h-9, px-2.5, text-sm from md) and a
rounded-md frame.

The changelog pages (`ReleaseDesk`, `ReleaseTimelinePage`) and their parts
(`ReleaseFilters`, `ReleasePicture`, `DragWindow`, `ReleaseTimeline`'s
`rail`) are the Svelte kit's. Everything renders in full and a script
narrows it in place (`blocks/content/release-list.ts`): each release is a
`[data-release]`, each change a `[data-change]` with its words, so the
search and the kind chip hide changes, kinds and releases, recount the head's
tags, refold the releases past `open` and swap their first line, and hide a
folded release's picture. Grouped and summary `ReleaseNotes` share one
markup for that. The window and the pictures come in as slots; the
timeline page takes a function child, `(v) => markup`, for each release's
picture, as `ReleaseTimeline` does for each line. A picture's parts carry a
`data-spot`: pointing at a change or a part lights every element with that
spot (`data-lit`) inside the block, and the block sends `spot-change` for
anything the picture redraws itself.

The pricing pages (`PricingPage`, `PricingCard`, `PricingCompare`,
`FaqSection`, `DotField`) are the Svelte kit's. Every billing mode's words
render and `blocks/site/pricing-mode.ts` shows the one the page's `Segmented`
(`data-pricing-mode`) asks for, inside the nearest `[data-pricing-root]`.
`PricingCompare` narrows its rows in place (`data-differs`), lights the column
under the cursor with `data-lit`, and shows one plan at a time on a phone with
`data-show`; its differences switch is Starwind's, sized to the Svelte one.

The docs reference page (`DocsReference`, `DocsNav`, `DocsBlocks`) and the
company pages (`ContactDirect`, `AboutEssay`, `Book`, `BookSteps`,
`CommitmentCards`, `ExperienceRail`, and `ContactChannels`' cards) are the
Svelte kit's. `DocsReference` puts every page in the HTML and a script shows
one (the menu, the pager and `<here>#~<key>` links switch pages; headings need
ids that are unique across the product's pages); the install block is a
`CodeBlock` with tabs and a `CheckList`, as `InstallBlock` has no Astro twin.
`Book` is run by core's `mountBooks` from its own script, and `BookSteps` shows
one book per step. The about page's person card is inline, as `PersonCard` has
no Astro twin.

The pages (`NotFoundPage`, `LegalPage`, `FaqPage`, `CvPage`) and
`RichBlocks` are the Svelte kit's. `LegalPage` puts every document in the HTML
under inline line tabs and a script shows one; `FaqPage` puts every question in
the HTML and a script narrows them and opens the matches with core's
`faqNeedle`; `CvPage`'s print button is a script. `LineTabs` has no Astro twin,
so the tabs are inline. `Question` takes its words as a `question` slot as well
as a prop.

## Using it in a project

A site's main stylesheet is two lines:

```css
@import "tailwindcss";
@import "#brand/styles/index.css";
```

`index.css` loads tw-animate, the fonts (`fonts.css`), core's `theme.css`,
`kit.css` and `sources.css`. The integration points `sources.css` at a
generated list of only the kit and core files the site imports (one
`@source` per file), and `fonts.css` at an empty file with `fonts: false`.
Without the integration, `sources.css` scans the whole kit and core.

Kit classes are found through those `@source` lines, never through the
module graph: Tailwind does not follow imports into packages.

The integration's options, the site module, the layout, icons, theme and the
lifecycle rule are in [docs/integration.md](../../docs/integration.md).

Colors come only from core's `theme.css`. `kit.css` carries Starwind's own
CSS with Starwind's default palette deleted, and points Starwind's extra
token names (`--primary-accent`, `--error`, `--outline`, ...) at core's theme
(BRAND.md section 3.1). Two more of Starwind's lines are deleted with the
colors, because they would override core: its `@custom-variant dark`
(core's keeps `.light` bands working inside dark pages) and its `--radius-*`
scale (core's `2xl`/`3xl`/`4xl` differ, and the brand's corner rules use
them; only `--radius-xs`, which core lacks, is kept).

## Layers

Each piece sits on one layer, and the layer says what it may render
(docs/integration/PLAN.md section 1):

| Layer | Pieces | May | May not |
| --- | --- | --- | --- |
| Tokens and logic | `@hmziq/brand-core` | class recipes, data, pure helpers | render |
| Primitives | small `components/` and `blocks/site/` pieces | spread rest, set `data-slot` | render an h1/h2 or a Container, read the site config (except ThemedImage and SocialIcon for `site.link`) |
| Pieces | `components/`, `blocks/content/` | read the site config for defaults, render an h3 or the `as` level | render a Container or an h1, fix their own width |
| Sections | Section, SectionHead, Hero, PageIntro, PostHeader, NewsletterBand, NavBar, the footers | own one Container, render the h2 through SectionHead; title sections render the h1 | nest a Container, put anything before their heading (only SectionHead's `kicker` over an h2) |
| Templates | SitePage, PostArticle, LegalDocument, NotFoundPage, ReleaseTimelinePage, MagazineIndex, BlogIndex, FaqPage | compose sections, one title section first | render a Container directly, put a slot before the title |
| Shell | SiteLayout | html, head, NavBar, main rhythm, footer, dev check | set type |

## Piece conventions

- The root carries `data-slot`, `class` is merged last with `cn()`, and the
  rest of the props spread onto the root (`Root<Tag, Props>` from
  `#brand/types.ts`).
- One word per concept: `lede` is the paragraph under a heading, `summary`
  one line of a card, `description` only SiteHead's, `tagline` only the site
  config's. `width` is `"narrow" | "wide"`, `as` a heading level, `picture`
  the image side, `variant` a visual alternative, `layout` an arrangement.
- Images are `Picture` (`{ src, alt, width?, height?, lineArt? }`); `lineArt`
  inverts a drawing made for dark pages on light ones.
- Topic colors come from `site.topicTone(topic)`. Function `tone` props
  still work for one release.
- A renamed prop keeps its old name as a deprecated alias for one release.
- Scripts wire elements with `mountEach` and `onPage` from
  `@hmziq/brand-core/page`, never `run()` plus an `astro:page-load` listener.

## The brand's changes to stock

The reference is the lab. Every stock file in `apps/lab/src/components/ui`
was diffed against a fresh `shadcn add` of the same component (shadcn 4.21,
style `base-vega`, 2026-10-01). The lab changes exactly two things, and the
same two are applied here to the Starwind copies (sidebar, sheet, skeleton,
dropdown, alert-dialog, checkbox, combobox, input-otp and toast joined with
the app blocks, and carry the changes below too):

| Change | In the lab | In this kit |
| --- | --- | --- |
| No movement on press | Button drops `active:not-aria-[haspopup]:translate-y-px` | Starwind ships no movement classes, so nothing to remove; `check-motion` guards it |
| Buttons carry their variant | Button adds `data-variant={variant}` on the root, for `theme.css`'s outline rule | `Button.astro` sets `data-variant` on both the button and the link branch |

Everything else the diff showed (`"use client"` lines, one unused `React`
import) is drift between the lab's snapshot and today's shadcn registry, not
a brand decision, and has no Astro equivalent.

On top of those, the kit makes six changes of its own, all forced by a
brand rule or by "the lab is right":

1. **The default button is the primary one.** Starwind's default variant is a
   black button and `primary` is separate; in the lab the default variant is
   `bg-primary`. `Button.astro` resolves a bare `<Button>` to `variant:
   "primary"`, and `button/variants.ts` uses the lab's base, variant and size
   classes (h-8 small, h-9 default, h-10 large, `text-sm`, `link` included).
   Starwind's `default` (black) variant still exists under its own name.
2. **Status colors never fill solid behind text** (BRAND.md section 4). The
   `info`, `success`, `warning` and `error` variants of Button and Badge use
   the soft recipe (`bg-success/10 text-success dark:bg-success/20`), like
   the lab's destructive button. Progress and slider indicators keep their
   solid fills: nothing is printed on them. Orange (`primary`) and the
   greys keep theirs.
3. **One icon set.** Starwind ships its icons as Tabler SVGs; the kit
   replaces every one with its Lucide twin (the sidebar's panel, the
   dropdowns' checks and chevrons, the checkboxes' check, the OTP's minus,
   the toast's five) and does not depend on `@tabler/icons`. Icons in the
   kit are Lucide (`@lucide/astro`), which renders the `lucide` class
   `theme.css` needs.
4. **Spinners and pulses respect reduced motion**: the skeleton's pulse and
   every spinner the stock animates (the toast's loader) carry
   `motion-reduce:animate-none`, as BRAND.md section 10 asks.
5. **`AlertTitle` renders a `<div>`, not Starwind's `<h5>`.** The lab's
   AlertTitle is a plain `<div data-slot="alert-title">` (porting rule 1,
   "where the two differ, React is right"), and the Svelte kit's alert
   carries the same div. The h5 also broke heading order wherever a Notice
   sat under h2/h3 headings.
6. **The combobox's icon-only trigger names itself**
   (`aria-label="Toggle suggestions"`), the way its Clear twin always has
   ("Clear selection"). Starwind ships both buttons unnamed; an unnamed
   icon-only button is an axe `button-name` violation wherever the input
   group renders.

## Updating stock components

`starwind.config.json` records the Starwind version each component came
from. To see upstream changes: `bunx starwind@latest update <component>
--diff` from this folder. Merge by hand: re-apply the table and the six
changes above after accepting anything.

Adding a component: `bunx starwind@latest add <name> -y --package-manager
bun` from this folder, then check it against the rules above
(`bun run check:colors`, `bun run check:motion` cover `src/`). `add` writes only
component files and `starwind.config.json` — it leaves `kit.css` alone (only
`init` writes the palette), but read the diff before keeping anything.

## Known stock differences to override per piece

Starwind's stock is one size step up from the lab's. Stock files keep
Starwind's own anatomy, so when a ported piece must match the lab exactly,
give the piece its own classes rather than editing stock:

- Inputs default to `h-11` `text-base` (Starwind) against `h-9` `text-sm`
  (the lab). Same for `field`, `textarea` and `select`.
- Card draws a `ring-1` instead of the lab's `border`, and its description is
  `text-base`.
- Table head cells use `text-muted-foreground` (Starwind) where the lab uses
  `text-foreground`; the height is `h-10` in both.
- Badge defaults to `text-sm` `px-3` (md); the brand's Tag recipe
  (`h-5 px-2 text-xs rounded-4xl`) is carried by the Tag piece itself.
- Alert is `p-4` with a `text-lg` title (Starwind) against the lab's
  `px-4 py-3` `text-sm` grid; Notice carries the lab's layout on the piece,
  and the title element is the lab's div now (change 5 above).

## The pieces (step 2.5)

Everything in the kits.md table is ported: the brand pieces in
`src/components/`, the site blocks and content pieces in `src/blocks/site/`,
and `SiteLayout` + `SiteHead`. `src/index.ts` names every piece, but
sites import pieces by path (`#brand/components/mark.astro`): importing the
index pulls the whole kit into the generated Tailwind sources. The rules and
the shape of each piece are the lab's (`apps/lab/src/components/brand`,
`apps/lab/src/sites/shared`); where Astro works differently, the difference
is one of these:

- **Props and slots.** ReactNode props became named slots (`Hero`'s `actions`,
  `note`, `aside`, `below`; `Notice`'s `icon`). Words are props: `Hero` and
  `PageIntro` take `title`, `accent` and `lede` (their old `title` and
  `lede` slots still work for one release; there is no slot above the h1).
  `style` takes a string or an object; objects are kebab-cased by
  `styleText` (`#brand/utils.ts`), because a style attribute ignores React's
  camelCase names.
- **Interaction follows Starwind's way**: small scripts that find elements by
  `data-slot`, wired once per page through `mountEach` / `onPage` from
  `@hmziq/brand-core/page` (with or without ClientRouter), no islands. Everything else ships no JS:
  - `CopyButton` swaps its icon and word on a `data-copied` attribute both
    markups are already in.
  - `CodeBlock` renders every tab's panel at build time and only shows and
    hides them; the raw code rides along in `data-code` for the copy button.
  - `Segmented` and `TopicChips` set `aria-pressed` in their group and
    bubble a `segmented-change` / `topic-change` CustomEvent with the value
    (the Astro stand-in for the lab's `onValueChange` / `onChange` props).
  - `Scene` mounts through core's `mountScene` in a dynamic import, so
    three.js only downloads when a scene is on the page. **A project using
    Scene installs `three` itself** (core's optional peer; the lab and the
    boilerplates carry it).
- **Item props take components.** `DataTable` cells are strings.
- **`SiteLayout` is the page shell here**: it renders the whole document
  (`<html lang>` from the site config, `SiteHead` through the `head` prop,
  which runs the theme, then `NavBar`, `<main>` and `SiteFooter`) because an
  Astro page needs a layout, not a wrapper div. The nav, footer, socials and
  theme come from the site config; `nav` and `footer` props override them,
  and the page passes its `path` for the current link (porting rule 7).
- `SearchBox` ships no script; the page that filters listens to the input.

## The app blocks (phase 10)

`src/blocks/app/` mirrors the Svelte kit's folder shape, one `.astro` file
per block with a `types.ts` where the Svelte kit has one, so the registry's
folder-shared items line up across the kits. Static blocks ship no JavaScript.
The interactive ones follow the entry's **Astro** line in `APP-BLOCKS.md`:

- Starwind's runtime owns the overlays: the sidebar (collapsing, the mobile
  sheet, Ctrl/Cmd+B, its cookie), the dropdowns, the sheet and the alert
  dialog open, move and close by themselves.
- A block's own `<script>` is small and delegated — it finds elements by
  `data-slot`, listens at `document` at the top level, and wires elements
  through `mountEach` / `onPage`.
  Pages talk to blocks through CustomEvents (`row-action`, `confirm`,
  `confirm-settle`, `setting-retry`, `theme-change`, `record-sheet-close`).
- Where the block's root is one of Starwind's popups, the stock keeps its
  own `data-slot` (the sheet's and dialog's content), so the block's name
  rides on a `data-slot-wrap` wrapper around it.
- The Combobox is Starwind's own `starwind/combobox`, as its contract entry
  says; the settings demo's time zone field wears it.
- Two blocks grew a hook for pages that stack same-named landmarks (the
  `/kit` gallery does): `TablePagination` takes `navLabel` (default
  "Pages"), and `DetailSection` accepts an `aria-labelledby` override — a
  literal beside `{...rest}` rendered the attribute twice and the browser
  kept the block's own. The Svelte kit's TablePagination has no `navLabel`
  yet; its stories show the states one per story, so nothing needs it there
  today.

## Installing the kit's own files (registry test, 2026-10-01)

Tested in a scratch Astro app, as kits.md step 2.1 asks:

- Starwind's CLI with a custom `--registry` file does **not** accept
  shadcn-shaped items. It wants its own manifest (`version` as a string,
  `components[]` with `type: "component"`), which the CLI does not document;
  three attempts all failed validation.
- The shadcn CLI with plain file items (`type: "registry:file"`, exact
  `target` paths) installs `.astro` files verbatim, kit imports intact. The CLI
  rewrites kit imports in `.ts` files to `src/components/brand/<path>`;
  new-project's codemod (`scripts/codemods/brand-imports.ts`) puts back
  `#brand/<path>.<ext>`.
  **This is the install method for the Astro registry** (kits.md step 3).
