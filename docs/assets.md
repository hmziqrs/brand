# Asset plan

**Part of the [master plan](./README.md). Work item 8.** Runs any time after [structure.md](./structure.md) step 1. Everything it reads comes from `@hmziq/brand-core`.

This plan generates logos, icons, social images, and later video and motion loops, from the brand's own code: theme tokens, the site roster, the logo recipe and the ring geometry. Editable sources and generated files live apart. Static assets come first, with a check that they're up to date. Video comes only after a test proves the motion can render frame by frame.

## What lives where

Sources are editable and committed. Exports are generated and committed, one folder per target, each with a `manifest.json`. Nothing generated goes in a source folder.

| Place | Holds |
| --- | --- |
| `assets/logos/source/` | Logo templates and settings (`logos.ts`, `parts.ts`), the icon pack (`pack.ts`), `settings.ts` |
| `assets/social/source/` | Social templates: `og.ts`, `signed.ts`, `post-cover.ts`, `banners.ts`, `thumbnail.ts`, `parts.ts`, `settings.ts` |
| `assets/test/source/` | The test card (`test-card.ts`) |
| `assets/video/source/` | The Remotion project (`src/`) for the intro, outro and thumbnail, and the render scripts (`scripts/`). Its own workspace package |
| `packages/brand-core/` | The inputs every render reads: `theme.css`, `color.ts`, `logo.ts`, the roster in `src/presets/hmziq.ts`, ring and motion code |
| `assets/logos/exports/` | Per site: tile, wordmark, lockup, PNGs, icon pack, `head.html`; and `manifest.json` |
| `assets/social/exports/`, `assets/test/exports/` | Social images and the test card, each with a `manifest.json` |
| `assets/video/exports/` | `intro.mp4`, `outro.mp4`, `manifest.json` |
| `assets/motion/exports/` | `<preset>.webm`, `ripple-turn-640.gif`, `manifest.json`. No source folder: the loops render from `assets/video/source/scripts/render-motion.ts` |

Asset scripts import four renderers from the root `devDependencies` in `package.json`: `sharp`, `@resvg/resvg-js`, `opentype.js` and `png-to-ico`. Remotion is pinned in `assets/video/source/package.json`.

### Who reads the exports

- `assets/logos/exports/<site-id>/`: `render-assets` copies the served subset into `packages/brand-core/icons/<id>/`, which core ships and the integration serves ([integration.md](./integration.md)).
- Other sites copy their folder into `public/` (see "Getting assets into sites and apps").
- `assets/social/exports/` is uploaded by hand, from `upload-list.md`, which `assets/social/source/banners.ts` writes.
- `assets/video/exports/` and `assets/motion/exports/` are read by no code in this repo; the site's motion components draw live rings instead.

### Commands

| Command | Does |
| --- | --- |
| `bun run render-assets` | Static logos, icons, social images and the test card, and their manifests. Then copies the served icon files into core's `icons/<id>/` and `packages/brand-svelte/static/` (`publicCopies`) |
| `bun run render-assets --name --symbol --out` | An icon pack for a name outside the roster |
| `bun run render:video` | Intro and outro MP4s and their manifest |
| `bun run render:motion` | Motion loops, the ripple-turn GIF and their manifest |
| `bun run og-maker` | Local page that tunes the signed card (port 4777) |
| `bun run check:assets` | The read-only check of logos, social images and the test card. Part of `bun run check` |
| `bun run check:assets --bytes` | Re-render and compare |
| `bun run check:media` | Video and motion manifests match their inputs. A release step, not part of `bun run check`; fix with `render:video` / `render:motion` |

## Inputs

| Input (in brand-core) | Used for |
| --- | --- |
| `theme.css`, `color.ts` | Every color, in every mode and band |
| `presets/hmziq.ts` (was `family.ts`) | Per-site names, symbols and URLs. Each site has a stable `id`. |
| `logo.ts` | Marks, wordmarks, lockups and icons. Its defaults are the approved logo. |
| `motion/rings.ts`, `rings.css` | Ring art, video and loops |
| `motion/scenes/` | Optional video art |
| `assets/fonts/` | Text in every asset |

Logos are drawn from the default look in `logo.ts`. No logo measurements are copied into templates, so the exported files and the on-page logo can't drift apart. Looks made in the logo tweaker aren't exported. If one becomes the new default in `logo.ts`, the exports regenerate from it.

BRAND.md and the Signature page apply: Onest and JetBrains Mono, token colors, two-letter marks, no rings in logos, no rings behind text. The blog's link cards carry the hero rings beside the text (see "The signed card" below).

## Folders

```text
assets/
├── logos/
│   ├── source/                  tile, wordmark and lockup templates + variant settings
│   └── exports/
│       ├── <site-id>/           tile.svg, wordmark.svg, lockup.svg, PNGs, favicon pack,
│       │                        site.webmanifest, head.html
│       └── manifest.json
├── social/
│   ├── source/                  og.ts, signed.ts, post-cover.ts, banners.ts, thumbnail.ts + settings
│   └── exports/                 sites/, blog/, avatars/, x/, linkedin/, github/,
│                                youtube/, manifest.json
├── video/
│   ├── source/                  Remotion project (its own workspace package)
│   └── exports/                 intro.mp4, outro.mp4, manifest.json
├── motion/
│   └── exports/                 <preset>.webm, ripple-turn-640.gif, manifest.json
└── fonts/                       static TTFs, variable WOFF2, licenses, where each file came from
```

- Everything generated is under `exports/`. Nothing generated goes in `source/`.
- Templates use token names (`{{foreground}}`), resolved at render time. No hex values in templates.
- Exported SVGs have resolved colors and outlined text, so they look right anywhere.
- SVGs come in variants, not sizes. PNGs come in the sizes listed below.
- Static exports (SVG, PNG, ICO, JSON) are committed. Video and motion files (MP4, WebM, GIF) go in Git LFS via `.gitattributes`, set up before phase 7. Manifests are normal files.

## Getting assets into sites and apps

- Astro sites on the integration copy nothing. Core carries the served part of every roster pack in `packages/brand-core/icons/<id>/` (exported as `@hmziq/brand-core/icons/*`), and `brand()` serves the site's pack at the base from prerendered routes; `SiteHead` links it ([integration.md](./integration.md), "Icons"). A file of the same name in `public/` wins, with a build warning; delete the copies, or set `icons: false` in `brand()` for a site that has its own icon on purpose.
- Other sites copy their folder from `assets/logos/exports/<site-id>/` into `public/` and paste `head.html` into the page head. The Svelte kit's `SiteHead` renders the same tags.
- New apps and boilerplates: `bun run render-assets --name "Paperplane" --symbol Pp --out <folder>` renders a full icon pack for a name that isn't in the roster.
- `svelte-app` and `astro-app` ship with a pack for a placeholder name, and that command in their README.
- Link previews need each site to serve its own HTML head. The other cards stay as files until their sites use them.

## Rendering rules

### Colors

- Resolve every token before rendering. An exported SVG never depends on CSS variables.
- Keep transparency. `toHex` drops alpha: the dark `line` token has alpha 0.22 and would come out as a solid `#FAFAFA`, turning faint rings solid. Emit hex plus `fill-opacity` / `stroke-opacity`. Add a Vitest test for this case in core first.
- Colors depend on context: dark, light, and inside `.band-orange`. `readTheme` reads only root and dark today. Extend it to read the band overrides from `theme.css`; don't copy them into a second palette.
- `--mark-square` is fixed. `--primary` changes with context.

### Fonts

- Node rendering (Satori, resvg) uses static font files: Onest 400, 500, 600 and JetBrains Mono 400. Never a synthesized weight. Variable fonts failed in earlier Satori tests, so static files come first.
- Browser rendering (the Storybook manager, video) uses the variable WOFF2.
- resvg loads only the listed fonts, with system fonts off. Browser renders wait until fonts have loaded.
- Each font file records where it came from and which Fontsource version it matches.
- Logo and favicon text is outlined. Compare with the kits' `Mark` and `Wordmark` components, including at 16px.

### Shapes and crops

- Maskable icons: everything important sits inside the centered circle whose radius is 40% of the canvas. A square that fits inside it is at most 56.6% of the canvas wide. The background can fill the rest. ([W3C icon masks](https://www.w3.org/TR/appmanifest/#icon-masks))
- Check marks at 16px and under circle and squircle crops. Check social images in each platform's crop.
- Text stays clear of rings everywhere.

### The signed card

The blog's link card (`signed.ts`), at 1200×630 and 1200×675. The blog renders it at build time with the same code; `post-cover.ts` renders the samples.

- Four corners, each 44px from the card's edges: the wordmark with its byline top left (32px, byline 0.72em, muted), the date top right, the host and path bottom left, the mark bottom right (60px).
- Corners are placed by their ink, not their line boxes: the tops of the letters touch the top line, and the address's baseline sits on the mark's bottom edge. Check it by measuring a render's pixels.
- The date and the address are a step smaller than the byline: 20px.
- The title sits alone between the rows, centered by its ink, weight 500, tracking -0.035em, balanced lines. A page's own lede goes under it at 26px, muted. Only words the page already shows.
- A post with a cover: one picture, its center at 69% of the card's width, top-aligned. It fades in from the card's left edge (invisible at 0, whole at 79%). Under the text it is blurred (blur 12) and lightly dimmed by the page color at 24%; from 40% to 63% of the width it comes into focus, and the right side is sharp. The blur is the same picture in the same place, never a second copy. The text keeps to the left half. Over the picture, the date sits on a small pill of the page color. All of these are `coverLook` in `signed.ts`; tune them with the OG maker.
- Anything without a cover, every other page included: the hero rings exactly as `Rings` draws them, 540px wide on the right edge, seeded by the title (a home card by the site's name, so it matches the home hero). The text keeps to the left 58%.

### The OG maker

`bun run og-maker` opens a local page (http://localhost:4777) that draws the signed card with the real renderer and lets you tune the cover look and the corner padding with sliders, compare presets, and copy or paste the settings as JSON. Paste the result into `coverLook` (and `signed.pad`) in `signed.ts`.

- `--covers <dir>` lists the JPEG and PNG files in a folder as covers to try; without it the kit's placeholder cover is used.
- `--port <n>` picks another port.
- A project that renders its own cards with a copy of `signed.ts` can copy `scripts/assets/og-maker.ts` next to it and point the imports at its copy. Projects that don't need it use this one.

OG images come from two tools, and they are separate on purpose. The blog's link card is drawn in process from `assets/social/source/signed.ts` with resvg. `bun run og-maker` is a local page that only tunes that card: it writes no files, and the chosen settings are copied back into `signed.ts` by hand. The site's own link images (`apps/site/public/og.png` and `apps/site/public/og/*.png`) are screenshots of its built `media/raw/og/` pages, taken in Chromium by `apps/site/scripts/render-og.ts` (`bun run --filter brand-site render:og`).

## Icon pack v2

- **`favicon-light.svg`.** A site whose mark has no material (a bare two-letter tile) gets a second favicon drawn with the dark palette's background and foreground swapped, so the mark reads on light pages and light browser chrome. Sites with a material (freeoxide, gpui-query, gpui-starter, oxlabs) don't need one: the material reads on both. `SiteHead` links it with `data-theme-favicon`, and core's theme runtime swaps the favicon's `href` when the theme changes. `--name --symbol --out` renders one too.
- **Relative manifest icons.** `site.webmanifest` lists its icons as `icon-192.png`, not `/icon-192.png`, so a pack works under any base path. The integration writes the manifest per site with core's `webManifest()`: `name` and `short_name` from the site config, and `id`, `start_url` and `scope` set to the site's base.
- **Copies in core.** `render-assets` copies the served subset of each roster pack (`favicon.svg`, `favicon-light.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest`) into `packages/brand-core/icons/<id>/`. They ship in core's `files` and `check:assets` checks them like any public copy. `packages/brand-svelte/static/favicon.svg` is a copy of the hmziq favicon and is checked the same way.
- **Served by the integration.** One prerendered route per file, from `site.icons` (default: core's pack for `site.id`; `{ dir }` for a pack of the site's own). With no pack for the id, no routes are injected.

## Up-to-date check

Each `exports/` folder has a `manifest.json` recording:

- every file's path, SHA-256, size and dimensions (plus duration, fps and codec for video);
- a digest of the target's inputs, the renderer versions and the render settings.

A target's inputs are: the theme and color code; the roster and content; templates and fonts; ring, scene and video code; the generator scripts and settings; the lockfile. Paths are sorted and bytes hashed. Outputs never count as inputs.

`bun run check:assets` is read-only and part of `bun run check` from phase 1. It:

- fails on missing files, changed files, stale inputs, missing manifests and public copies that don't match;
- names the target and the command that fixes it;
- reads the working tree, not git HEAD.

`check:assets` covers the logos, social and test-card targets in full, and runs in `bun run check`. `bun run check:media` (the same script with `--media`) checks the video and motion manifests: it recomputes the input hashes and renderer versions and fails when they differ from the manifest. It is a release step, not part of `bun run check`, because a stale video takes minutes to re-render and rewrites the LFS media. Fix it with `bun run render:video` or `bun run render:motion`. It does not check the MP4, WebM or GIF bytes. Public copies are covered by `publicCopies` in `scripts/assets/assets-lib.ts`.

Test it with a changed theme, an edited template, a broken export and a stale public copy, and confirm it never writes a file.

macOS and Ubuntu CI can render slightly different bytes. CI checks manifests and inputs. `bun run check:assets --bytes` re-renders into a temp folder and compares, without touching committed files.

## Appendix: platform sizes to recheck

Platform sizes change. Before exporting a target, check its official page and add the link and date here.

| Surface | Current target | Check against |
| --- | --- | --- |
| Maskable icon | Safe circle radius 40%; 512×512 | [W3C manifest spec](https://www.w3.org/TR/appmanifest/#icon-masks) (checked 2026-09-27) |
| Browser and app icons | SVG + ICO; PNG 16/32/48; apple-touch 180; Android 192/512 | Browser docs |
| OG and LinkedIn shares | 1200×630 (LinkedIn has used 1200×627) | [Meta images in link shares](https://developers.facebook.com/docs/sharing/webmasters/images) — at least 1200×630 for best display (checked 2026-10-01) |
| X large-image card | 1200×675 | [X card docs](https://developer.x.com/en/docs/x-for-websites/cards/overview/summary-card-with-large-image) — 16:9 matches the in-timeline crop (checked 2026-10-01) |
| X profile and header | 400×400, 1500×500 | [X help, customizing your profile](https://help.x.com/en/managing-your-account/how-to-customize-your-profile) (checked 2026-10-01) |
| LinkedIn profile and background | 400×400, 1584×396 | [LinkedIn Help a568217](https://www.linkedin.com/help/linkedin/answer/a568217) (checked 2026-10-01) |
| LinkedIn Page logo and cover | 400×400, 1512×256 | [LinkedIn Help a563309](https://www.linkedin.com/help/linkedin/answer/a563309/image-specifications-for-your-linkedin-pages-and-career-pages) |
| GitHub repo preview | 1280×640 (minimum 640×320, under 1MB) | [GitHub docs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview) (checked 2026-10-01) |
| YouTube thumbnail | 3840×2160 | [YouTube help](https://support.google.com/youtube/answer/72431) — 3840×2160 for videos, 16:9, minimum width 640 (checked 2026-10-01) |
| YouTube upload | 1080p H.264 MP4, SDR BT.709, 4:2:0, faststart | [YouTube encoding docs](https://support.google.com/youtube/answer/1722171) — H.264 High, 4:2:0, BT.709 for SDR, moov atom first (checked 2026-10-01) |
| YouTube end screen | The last 5–20 s of videos at least 25 s long; up to 4 elements | [YouTube help](https://support.google.com/youtube/answer/6388789) (checked 2026-10-01) |

## History (done)

### What gets made, in order

| # | Asset | Outputs | Done when |
| --- | --- | --- | --- |
| 1 | Foundations | Fonts with licenses; color resolver with alpha and band contexts; stable site ids; one test render; `check:assets` | Alpha, band colors and fonts render correctly; the check fails on a stale file and passes after a re-render |
| 2 | Logos | Per site: tile, wordmark and lockup SVGs; mark PNGs at 16, 32, 48, 64, 128, 256, 512, 1024; wordmark and lockup PNGs at 512 and 1024 wide | All 8 match the `Mark` and `Wordmark` components side by side, including at 16px |
| 3 | Icon packs | Per site: `favicon.svg`, `favicon-light.svg` (bare marks only), PNG 16/32/48, ICO, apple-touch 180, Android 192/512, maskable 512, `site.webmanifest`, `head.html`. The `--name --symbol` command. | Crops checked; a pack renders for a name outside the roster |
| 4 | OG cards | 1200×630 OG and 1200×675 X cards for the 8 sites | Reviewed. Each site's preview goes live when that site serves its own head. |
| 5 | Blog cover template | The signed card: 1200×675 cover and 1200×630 OG per post, on its cover or on rings, and a card for every other page | Approved on the blog; samples render from `post-cover.ts` |
| 6 | Profiles and repo previews | Avatars 400×400; X and LinkedIn banners; GitHub previews 1280×640 for confirmed repos | Sizes checked; an upload list for the real accounts |
| 7 | Video | 1920×1080 intro and outro MP4; a 16:9 thumbnail template | The frame test passes; fonts load; end-screen timing checked |
| 8 | Motion loops | Each moving ring preset as a 1920×1080 WebM; a 640-wide `ripple-turn` GIF; lattice loop optional | Each loop has a set period; the seam is checked |

- Sites come from `family.ts`.
- Moving presets come from `ringPresets` minus `still`.
- APNG and Lottie are out.
- Uploading to platforms and wiring previews on live sites are separate steps, done after the files exist.

### Video and motion: frame test first

The live rings and scenes run on the browser clock (`requestAnimationFrame`, `performance.now`), and the network scene builds up state frame by frame. Remotion asks for frames in any order, so that code can't be reused as it is.

1. Write a frame adapter: given a seed, settings and a time, it returns the exact state. Stateful parts become time-based.
2. Use colors from the resolver (with alpha) and a fixed canvas size.
3. Drive every animation from the frame number. Ring movement reproduces the actual keyframes in `rings.css`, not just the preset names.
4. The test: frame N rendered directly, in sequence, and after seeking backward looks the same. Start with rings; the lattice comes later and is optional.
5. Give each loop an explicit period and a seamless boundary with no duplicated last frame.
6. Before building, check Remotion's license, the browser and encoder setup, and WOFF2 loading, with pinned versions.

The browser versions of the rings and scenes stay as they are.

### Decisions

| Decision | Default | Needed before |
| --- | --- | --- |
| Production URLs and per-site HTML | No page serves them yet | Turning on link previews for a site |
| The existing blog photo | Keep it | Replacing it |
| Rings in social banners | Ring-free until decided | Final social layouts |
| Which accounts and repos exist | Only confirmed ones | Phase 6 |
| Remotion | Chosen for phases 7–8, pinned at 4.0.531 in `assets/video/source`. The frame test passed first, and its license is free for this repo (an individual's; a for-profit company with more than 3 people would need one from remotion.pro) | Resolved 2026-10-01, before phase 7 |
| YouTube end screen | Layout and length chosen with the real channel | Final outro |
| Large files | Git LFS for video and motion exports — set up: git-lfs installed, the filter wired into the repo's git config, `.gitattributes` tracking the MP4/WebM/GIF exports. Blobs committed as plain files before it stay that way in history | Phase 7 (closed late, 2026-10-02) |

### Remotion and root tooling

Static renderers (Satori, `@resvg/resvg-js`, `png-to-ico`, an outline tool) go in the root tooling, pinned after the phase-1 test render. Remotion lives in `assets/video/source/package.json`; add that folder to the workspace globs when it's created.
