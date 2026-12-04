# Using the kit in an Astro site

How a site adopts the Astro kit: install it, point the integration at one site config, write two CSS lines, and build pages from kit pieces. The plan this came from is [integration/PLAN.md](./integration/PLAN.md); the brand rules are in [BRAND.md](../BRAND.md).

The reference site is `boilerplates/astro-app`: its `src/site.ts`, `astro.config.ts`, `src/styles/app.css` and `src/layouts/Site.astro` are the four files every site needs.

## Two ways in

| Mode | What the site has | Kit imports resolve through | Integration |
| --- | --- | --- | --- |
| Package | `@hmziq/brand-astro` and `@hmziq/brand-core` as dependencies: a workspace package in this repo, a git submodule (`vendor/brand`) in a site repo, or a tarball | the site's `package.json` `imports`: `"#brand/*": "@hmziq/brand-astro/*"` | `brand()` from `@hmziq/brand-astro/integration` |
| Copy | the kit's files copied into `src/components/brand` from the Astro registry; only `@hmziq/brand-core` from npm | `"#brand/*": "./src/components/brand/*"` | core's Vite plugins (`brandSite()`, `brandTextures()`) |

Package mode is the first-class one: the site gets kit fixes by moving a version, and the integration does the wiring. Copy mode is for a site that wants to own and edit the files; it updates by running the registry's add command again and reading the diff.

`@hmziq/brand-astro` stays `private` for now (publishing to npm needs the owner's sign-off), so package mode means the workspace or a submodule.

## Package mode

### 1. Install

In a site repo, add the brand repo as a submodule and put its packages in the site's workspaces:

```sh
git submodule add https://github.com/hmziqrs/brand vendor/brand
```

```json
{
  "workspaces": ["apps/*", "packages/*", "vendor/brand/packages/brand-core", "vendor/brand/packages/brand-astro", "vendor/brand/packages/brand-check"]
}
```

Then in the Astro app's `package.json`:

```json
{
  "imports": { "#brand/*": "@hmziq/brand-astro/*" },
  "dependencies": {
    "@hmziq/brand-astro": "workspace:*",
    "@hmziq/brand-core": "workspace:*",
    "@tailwindcss/vite": "^4.3.0",
    "astro": "^7.3.5",
    "tailwindcss": "^4.3.0"
  },
  "devDependencies": { "@hmziq/brand-check": "workspace:*" }
}
```

`bun install` runs core's `prepare` (tsup), which builds `dist/`. Core ships compiled, so a site never imports core's TypeScript source. `three` is an optional peer: add it only when a page uses `Scene` or another 3D piece. CI checkouts need `submodules: recursive`.

### 2. The integration

```ts
// astro.config.ts
import { defineConfig } from "astro/config";
import brand from "@hmziq/brand-astro/integration";

export default defineConfig({
  integrations: [brand({ site: "./src/site.ts" })],
});
```

`brand()` takes these options:

| Option | Default | What it does |
| --- | --- | --- |
| `site` | (required) | Path to the site module, relative to the project root. A bare roster id (`"blog"`) is deprecated: it reads the hmziq preset. |
| `markdown` | `true` | Puts core's four rehype plugins (callout, code-meta, heading-anchor, table) on Astro's unified processor, in front of any the site has, and turns Astro's own highlighter off. |
| `fonts` | `true` | Loads Onest and JetBrains Mono from `#brand/styles/fonts.css`. `false` leaves the faces to the site. |
| `tailwind` | `true` | Adds `@tailwindcss/vite` when the config has no Tailwind plugin. |
| `css` | `"auto"` | `"auto"` points Tailwind at only the kit and core files the site imports. `"all"` scans the whole kit and core (a gallery that renders every piece). |
| `aliases` | `{}` | Extra import prefixes the source scan follows, each with the folder it stands for: `{ "$brand": "./vendor/brand/packages/brand-astro/src" }`. A Vite `resolve.alias` that points into the kit or core is followed without it, so a site on a legacy alias needs no `@source` lines. |
| `textures` | `"auto"` | Copies only the shader textures the built pages name. `"all"`, or a list of preset ids or file names to add. A site with on-demand routes gets them all. |
| `texturesPath` | `"_brand/textures/"` | The URL folder under the base the textures are served from. |
| `icons` | `true` | Serves the site's icon pack (below). |
| `check` | `"warn"` | Runs the brand rules on the built pages with `@hmziq/brand-check` when it is installed. `"error"` fails the build; `false` skips it. |
| `extensions` | `[]` | Add-ons with `brand:setup` and `brand:build:done` hooks (below). |

What it does on `astro:config:setup`:

- loads the site module and serves it as `virtual:hmziq/site`;
- sets Astro's `base` from the site's `basePath` when the config has none, and fails when both are set and differ;
- writes the generated Tailwind source list and points `#brand/styles/sources.css` at it;
- adds Tailwind, the Markdown plugins, the texture plugin and `ssr.noExternal` for core and the kit;
- injects the icon routes;
- warns in dev and fails the build when core's source is newer than its `dist/` (fix: `bun install`, or `bun run --filter @hmziq/brand-core build`);
- after a kit update, prints every `Breaking:` and `Migrate:` note between the version the site last ran and the current one, once.

On `astro:build:done` it copies the textures, warns about kit files that loaded but were not in the Tailwind sources, and runs the brand check.

### 3. The site module

One object per site holds everything the kit reads: identity, nav, footer, socials, author, newsletter, feeds, share images, theme. Write it once and every piece takes its defaults from it. A prop on a piece always wins over the config.

```ts
// src/site.ts
import { defineSite } from "@hmziq/brand-core/site";

export default defineSite({
  id: "notes",
  url: "https://notes.example.com",
  name: "Notes",
  tagline: "Notes on building things.",
  nav: [
    { label: "Posts", href: "/posts" },
    { label: "Topics", href: "/topics", match: ["/topic"] },
  ],
  cta: { label: "Subscribe", href: "/newsletter" },
  footer: {
    columns: [{ title: "Read", links: [{ label: "All posts", href: "/posts" }, { label: "RSS", href: "/rss.xml" }] }],
  },
  socials: [
    { platform: "github", href: "https://github.com/ada" },
    { platform: "x", href: "https://x.com/ada" },
  ],
  author: { name: "Ada", symbol: "Ad", href: "/about" },
  newsletter: { action: "/api/newsletter/subscribe", mode: "json", page: "/newsletter", note: "One email when a post goes up." },
  feeds: { rss: "/rss.xml" },
  og: { image: { src: "/og.png", width: 1200, height: 630, alt: "The blog" } },
});
```

- Nothing about a person or a group of sites is built in. `author`, `socials`, `maker`, `signature` and the footer's family row (`family: { title, sites }`) show only what the config gives. A config with none of them renders none of them.
- `strings` rewords any word the kit writes on its own (a deep partial over the English defaults), and `credit` controls the kit's credit line in the footer. Both are in "Make it yours" below.
- `preset` merges shared input under this one: `defineSite({ preset: hmziq, id, url })` with `hmziq` from `@hmziq/brand-core/presets/hmziq` is how hmziq's own sites get their family row, author and icon pack.
- Paths in the config are site paths without the base. The kit bases them through `site.link()`. URLs passed as props are used as given.
- `site.handle("x")` reads the X handle from the socials, for `twitter:site` and ShareBar's `via`. SiteHead writes `twitter:creator` from the author's X social (`author.socials`, a handle or a profile URL); a page can still pass `head.twitter`.
- `topics.tones` pins a topic to a color; anything unpinned gets teal, purple or pink by a hash of its name. `topics.href` and `tags.href` give topic and tag pages.
- `theme.default` (`"dark"`) and `theme.storageKey` (`"theme"`) set the theme runtime.
- `icons: { dir: "./brand/icons" }` serves the site's own icon pack; `false` serves none. Core's rendered packs are served only for a site listed in its own `family` (the preset's sites).

The full shape is `SiteInput` in `packages/brand-core/src/site.ts`. Kit pieces read the resolved `Site` through `import { site } from "#brand/site.ts"`; a site's own code can do the same. Never import `virtual:hmziq/site` directly.

### 4. The stylesheet

Two lines:

```css
/* src/styles/app.css */
@import "tailwindcss";
@import "#brand/styles/index.css";
```

`index.css` loads tw-animate, the fonts, core's `theme.css`, the kit's `kit.css` and the class sources. The site's own `src/` is scanned by Tailwind as usual. Without the integration (or with `css: "all"`), `sources.css` falls back to scanning the whole kit and core.

### 5. Imports

Kit files are imported by path, with the extension:

```ts
import SiteLayout from "#brand/blocks/site/site-layout.astro";
import Section from "#brand/blocks/site/section.astro";
import { cn } from "#brand/utils.ts";
import type { NavItem, Picture } from "#brand/types.ts";
```

Core is imported by its package exports (`@hmziq/brand-core/recipes`, `/site`, `/page`, `/theme`, `/social`, ...). There is no barrel to import from: the kit exports `./integration`, `./package.json` and `./*` (every file under `src/`). `#brand/...` without an extension does not resolve in TypeScript. For `astro check` to type the kit's own files, the site's `tsconfig.json` may need the kit's `src` in `include`.

### 6. The layout

`SiteLayout` is the whole document: `<html lang>` from the site config, `SiteHead`, `NavBar`, `<main>` with the page rhythm, `SiteFooter`, and in dev a console check of the brand rules (`BrandDevCheck`). A site's layout is usually a thin wrapper:

```astro
---
// src/layouts/Site.astro
import SiteLayout, { type Props as SiteLayoutProps } from "#brand/blocks/site/site-layout.astro";

type Props = Pick<SiteLayoutProps, "head" | "rhythm">;
const { head, rhythm } = Astro.props;
---

<SiteLayout head={head} rhythm={rhythm} nav={{ sticky: true }}>
  <slot />
</SiteLayout>
```

| Prop | What it does |
| --- | --- |
| `head` | `SiteHead`'s props: `title`, `description`, `canonical`, `image`, `xImage`, `type`, dates, `noindex`, `structuredData`, `clientRouter`, ... |
| `path` | The current path for the nav. Default: the page's URL. |
| `rhythm` | `"landing"` (default), `"page"` for inner pages, `"flush"` when the page sets its own spacing. |
| `nav` | NavBar props over the config (`sticky`, `variant`, `cta`, `announcement`, ...). `false`: no header. |
| `footer` | SiteFooter props over the config (`variant`, `lede`, `newsletter`, ...). `false`: no footer. |
| `theme` | The class the page is served with before the runtime applies the stored choice. Default: the config's. |

Slots: `head` (more head tags), `banner` (above the header), `header` (replaces NavBar), `nav-end` (NavBar's end slot), `footer` (replaces SiteFooter), `after` (after the footer: a `ConsentBanner`, a toaster).

A page:

```astro
---
import Site from "../layouts/Site.astro";
import SitePage from "#brand/blocks/site/site-page.astro";
import Prose from "#brand/blocks/site/prose.astro";
---

<Site head={{ title: "About", description: "Who writes this." }} rhythm="page">
  <SitePage title="About" lede="Who writes this, and why.">
    <Prose size="page"><p>...</p></Prose>
  </SitePage>
</Site>
```

`SiteHead` on its own (for a site that keeps its own shell) renders the title, description, robots, canonical, icon links, `theme-color`, Open Graph, article and X tags, feeds and JSON-LD, all on the site's one origin, then the theme runtime. Share images: a `HeadImage`, an imported image with its `alt`, a `Picture`, or `false`. The default is the config's `og.image`.

### 7. Icons

Core carries a rendered pack for each site in the hmziq preset in `packages/brand-core/icons/<id>/`, served only to sites that use the preset (their `family` lists their id): `favicon.svg`, `favicon-light.svg` (bare marks only), `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png` and `site.webmanifest`. The integration serves the site's pack at the base with prerendered routes, writes the manifest's `name`, `short_name`, `id`, `start_url` and `scope` from the config, and `SiteHead` links them. Where the pack has a light favicon, the theme runtime swaps the favicon with the theme.

A file already in `public/` wins and is not served from the pack (the build warns). Delete the copies from `public/` to use the pack, or set `icons: false` in `brand()` when the site has its own icon on purpose. Any other site renders its own pack with `bun run render-assets --name "My site" --symbol Ms --out <folder>` and serves it with `icons: { dir }` in the site config: astro-app does this for its example pack (`icons: { dir: "./icons" }`, the files in `boilerplates/astro-app/icons/`). See [assets.md](./assets.md).

### 8. Theme

Dark is the default. The runtime is core's (`@hmziq/brand-core/theme`); `SiteHead` renders it inline first in `<head>` through `ThemeInit`, so the stored mode paints before the page shows and survives ClientRouter swaps, bfcache and other tabs. `NavBar` renders the `ThemeToggle` (`toggle: false` turns it off).

- The choice is stored under `theme` (or `site.theme.storageKey`) as `"dark"`, `"light"` or `"system"`.
- Scripts call `getTheme()`, `setTheme(mode)`, `toggleTheme()` and `onThemeChange(cb)`, or dispatch `brand:theme-set` with `{ mode }` and listen for `brand:theme-change` with `{ mode, resolved }`.
- Only the `dark` class on `<html>` is written, plus `style.colorScheme` and `data-theme-mode`.

Don't ship a second theme script or toggle.

### 9. Scripts and the page lifecycle

Element wiring, observers and timers go through core's lifecycle helpers, which run once per page with or without ClientRouter and clean up on `astro:before-swap`:

```ts
import { mountEach, onPage } from "@hmziq/brand-core/page";

mountEach<HTMLElement>("[data-slot=my-piece]", (el) => {
  const observer = new ResizeObserver(() => {});
  observer.observe(el);
  return () => observer.disconnect();
});

onPage(() => {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
});
```

Never write `run(); document.addEventListener("astro:page-load", run)`: it runs twice on the first page and never cleans up. A delegated listener on `document` at the top level of a module script needs neither helper.

### 10. Checks

`@hmziq/brand-check` runs the brand rules: `colors`, `motion`, `labels` and `scale` (whole 4px spacing steps, text on the type scale) on source files, `above-h1` and `labels` on built HTML.

```sh
bunx brand check                     # ./src, and ./dist when it holds pages
bunx brand check src --html dist     # explicit
bunx brand check --rules labels,above-h1 --format json
```

- `brand-check-ignore-next-line <rule>` in a comment skips the next line; `data-brand-allow="above-h1 labels"` on an element skips its subtree in HTML.
- `package.json` `"brand": { "check": { "exempt": ["globs"], "warn": ["rules"] } }` sets exemptions and warn-only rules.
- The integration runs the HTML rules after every build (`check` option). In dev, `SiteLayout`'s `BrandDevCheck` warns in the console about text above the h1, a second h1, tracked uppercase, mono outside code and a second orange band.

See [packages/brand-check/README.md](../packages/brand-check/README.md).

### 11. Updating

The four packages (`@hmziq/brand-core`, `@hmziq/brand-astro`, `@hmziq/brand-check`, `@hmziq/brand-svelte`) share one version, set by Changesets. While the kit is 0.x a minor bump is breaking and a patch is a feature or a fix. Every breaking change ships with a `Migrate:` block of exact steps.

```sh
bun vendor/brand/scripts/consumer-update.ts            # move the submodule to the latest release tag
bun vendor/brand/scripts/consumer-update.ts 0.4.0      # or to a version
bun vendor/brand/scripts/consumer-update.ts --dry-run  # only print the notes
bun vendor/brand/scripts/ensure-built.ts               # rebuild core's dist/ when its source changed
```

`consumer-update.ts` checks out the tag, runs `bun install`, prints every `Breaking:` and `Migrate:` block between the two versions and rebuilds core if needed. Commit the new submodule pointer yourself. The release side is in [.changeset/README.md](../.changeset/README.md).

## Copy mode

`bun run new-project astro <folder>` starts a copy-mode site: it copies `astro-app`, installs the whole kit from the Astro registry into `src/components/brand`, maps `#brand/*` to that folder and points core at npm. To add one piece to an existing copy-mode site:

```sh
bunx shadcn@latest add @hmziq/<piece>
```

The add command writes `src/components/brand/...` paths into `.ts` files; run `scripts/codemods/brand-imports.ts` from the brand repo over the kit folder to put back `#brand/<path>.<ext>` (new-project does this).

Without the Astro integration, the site wires what it needs itself:

```ts
// astro.config.ts
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import { brandSite, brandTextures } from "@hmziq/brand-core/vite";

export default defineConfig({
  vite: {
    plugins: [tailwindcss(), brandSite({ site: "./src/site.ts", root: process.cwd() }), brandTextures()],
    ssr: { noExternal: ["@hmziq/brand-core"] },
  },
});
```

- `brandSite()` serves `virtual:hmziq/site`, so `#brand/site.ts` works. Add `@hmziq/brand-core/site-env.d.ts` to the tsconfig `types` for its types.
- `brandTextures()` serves shader textures under `<base>_brand/textures/` (`brandTextures({ path })` moves them) and emits them in the build.
- Markdown: put core's four rehype plugins on `markdown.processor: unified({ rehypePlugins })` and set `syntaxHighlight: false` (the integration's `markdown.js` is the reference).
- Icons: put the site's own pack in `public/` (render one with `bun run render-assets --name --symbol --out`).
- Tailwind sources: the kit sits in `src/`, which Tailwind scans; add `@source` for `node_modules/@hmziq/brand-core/src`.

Everything else (the site module, the two CSS lines, the layout, the theme and the lifecycle rule) is the same as package mode.

## Make it yours

The kit is building blocks. It names no person, no company and no family of sites on its own, so a site can be anyone's, or no one's. These are the knobs to adopt it as your own, smallest first.

### 1. The site config

Everything a visitor reads about who made the site comes from `src/site.ts`. Leave a field out and the kit shows nothing for it.

| Field | What it sets | Default |
| --- | --- | --- |
| `id`, `url`, `name`, `shortName`, `wordmark`, `tagline`, `description` | Identity: titles, the logo word, meta, the manifest | `name` and `wordmark` are the `id` |
| `nav`, `cta`, `github` | The header | none |
| `footer` | `variant` and the link `columns` | `columns`, no links |
| `socials` | The footer's profile row, `twitter:site`, ShareBar's `via` | none |
| `author` | Byline, `twitter:creator`, ContactDirect's mark | none |
| `maker` | The small line after the wordmark ("by Ada") | none |
| `family` | The footer's row of your other sites: `{ title, sites }` | none, and the row is not rendered |
| `signature` | The giant word the footer signs off with | the wordmark; `false` for none |
| `copyright` | The legal line's holder and link | the site's name |
| `strings` | Every word the kit writes on its own | English |
| `credit` | The kit's credit line in the footer | on |
| `icons` | `{ dir }` for your icon pack, or `false` | none |

**Strings.** Each piece's labels, button words, empty states and messages come from one typed dictionary, `KitStrings` in `@hmziq/brand-core/strings`. Override any part of it, at any depth:

```ts
strings: {
  footer: { rss: "Feed", family: "Our other sites" },
  share: { on: "Post to {name}" },
  newsletter: { submit: "Sign up", done: "Check your inbox." },
},
```

`{name}`-style holes are filled by the piece. A prop on a piece still wins over both. In the Svelte kit, call `setBrandSite(site)` (from the kit's `site.ts`) once at the top of the root layout so its pieces read the same config.

**Credit.** The footer ends with one small line, "Built with the hmziq brand kit", linked to the kit's repository. Keep it on for free personal use: the kit's license asks for it. `credit: { label: "Made with the hmziq kit" }` rewords it, but the label has to keep naming the kit (it must contain "hmziq"). `credit: false` is only for holders of a paid license, and for the kit maker's own sites. Personal use without the credit needs a paid license, and commercial use needs a paid license whether or not the credit shows. See [LICENSE](../LICENSE).

**Presets.** A preset is site input without `id` and `url`, for things several sites share: a team's family row, an author, strings in another language. Pass it as `preset` (or a list of them); it merges deeply under the site's own input, the site winning key by key, and arrays replacing. `@hmziq/brand-core/presets/hmziq` is the kit maker's own: use it only for hmziq's sites.

### 2. The brand color and tokens

`--primary` is oxide orange. Point it at another color, or change the colors themselves, in `theme.css`: see "Change the brand color" in the [README](../README.md#change-the-brand-color). A site on the package can override the same custom properties in its own stylesheet after `#brand/styles/index.css`, in both `:root` and `.dark`. Run the contrast check after.

### 3. Fonts

`brand({ fonts: false })` stops the kit loading Onest and JetBrains Mono. Load your faces and set `--font-sans` (and `--font-mono`, `--font-heading`) in your stylesheet.

### 4. Mark, logo and icons

`Wordmark` writes the config's `wordmark`; `Mark` draws a two-letter symbol (yours in `author.symbol` or a family entry). Render your icon pack with `bun run render-assets --name "Acme" --symbol Ac --out ./icons` and serve it with `icons: { dir: "./icons" }`, or put your own files in `public/`. See [assets.md](./assets.md).

### A complete neutral config

A site that names no author, has no socials and no family:

```ts
// src/site.ts
import { defineSite } from "@hmziq/brand-core/site";

export default defineSite({
  id: "acme",
  url: "https://acme.example",
  name: "Acme",
  tagline: "Tools that stay out of the way.",
  nav: [
    { label: "Docs", href: "/docs" },
    { label: "Pricing", href: "/pricing" },
  ],
  cta: { label: "Get started", href: "/docs" },
  footer: {
    variant: "columns",
    columns: [
      { title: "Product", links: [{ label: "Docs", href: "/docs" }, { label: "Pricing", href: "/pricing" }] },
      { title: "Legal", links: [{ label: "Privacy", href: "/privacy" }, { label: "Terms", href: "/terms" }] },
    ],
  },
  copyright: { holder: "Acme" },
  strings: { footer: { columns: "Site" } },
  // Free personal use: keep the credit on. Turn it off only with a paid license.
  credit: true,
  icons: { dir: "./icons" },
});
```

The built site shows Acme's name, nav and footer, the kit's credit line, and nothing else about anyone. `bun run check:neutral` in the kit builds a config like this and checks the output names no one but the kit in its credit.

## Extensions

An extension is `{ name, hooks: { "brand:setup"?, "brand:build:done"? } }` passed in `brand({ extensions })`. `brand:setup` gets the loaded site, the Astro config, the options, the codegen folder and the logger, plus `addSource(path)` (a file Tailwind should scan), `addVitePlugin(plugin)` and Astro's `injectRoute`. `brand:build:done` gets the site, the config, the output folder and the built pages. Types: `BrandExtension` in `@hmziq/brand-astro/integration`.

## Not in the kit

- **OG and social cards.** Sites render their own (for example an `og.png.ts` endpoint) and point `SiteHead` at them through `og.image` in the site config or the `image` prop. A card renderer can come later as an extension.
- Routing and navigation. Pieces never read the URL beyond the current path for the nav; pages pass data in.
- Content. Pages pass posts, docs and releases in as data or the default slot.
