import families from "./families.json";
import { KEYWORDS } from "./keywords.ts";
import pieceFile from "./pieces.json";
import corePackage from "../brand-core/package.json";
import { llmsText, type LlmsLink, type LlmsSection } from "../brand-core/src/llms.ts";

export type Driver = { aria: string; slot?: string; use: string };
export type Recipe = { need: string; compose: string };
export type Family = {
  family: string;
  primitive: string;
  parts: readonly string[];
  docs: string;
  props?: string;
  variants: Readonly<Record<string, string>>;
  drivers: Readonly<Record<string, Driver>>;
  recipes: readonly Recipe[];
  replaces: readonly string[];
  replacedBy?: Partial<Record<string, string>>;
  invariants: readonly string[];
  doNot: readonly string[];
  classes?: string;
};
export type PieceRole = "primitive" | "part" | "recipe" | "block" | "template" | "internal" | "deprecated";
export type Piece = {
  name: string;
  group: string;
  job: string;
  visual: string;
  sharedJobReason?: string;
  astro: string;
  svelteFile: string;
  svelteItem: string;
  astroItem: string;
  astroFile?: string;
  props?: string;
  decision?: string;
  pattern?: string;
  pending?: "svelte" | "astro";
  role?: PieceRole;
  family?: string;
  docs?: string;
  replacedBy?: string;
};
export type PageKind = "guide" | "foundation" | "component";
export type PageRef = {
  slug: string;
  title: string;
  kind: PageKind;
  href: string;
  md: string;
  pieces: readonly string[];
};
export type DocsGroup = { title: string; pages: readonly PageRef[] };
export type BlockGroup = { slug: string; title: string; pieces: readonly string[] };
export type SectionKind = "driver" | "variant" | "parts" | "piece";
export type DocsSection = {
  id: string;
  title: string;
  text: string;
  kind: SectionKind;
  pieces: readonly string[];
};
export type DocsPage = Omit<PageRef, "pieces"> & {
  group: string;
  visual: string;
  family: Family | undefined;
  pieces: readonly Piece[];
  sections: readonly DocsSection[];
  replaces: readonly string[];
  recipes: readonly Recipe[];
  invariants: readonly string[];
  doNot: readonly string[];
  props: readonly string[];
};
export type PropsRow = { name: string; type: string; optional: boolean; default?: string };
export type PropsTable = Record<string, PropsRow[]>;
export type CliPieceDetail = {
  props?: readonly string[];
  propsType?: string;
  parts?: KitParts;
  slots?: KitSlots;
  note?: string;
  example?: { svelte?: string; astro?: string };
};
export type Snippet = { svelte?: string; astro?: string };
export type Snippets = Record<string, Snippet>;
export type RegistryPiece = {
  name: string;
  role: PieceRole | null;
  family: string | null;
  job: string;
  visual: string;
  docs: string | null;
  props: string | null;
  svelte: { import: string | null; file: string | null };
  astro: { import: string | null; file: string | null };
  composes: string[];
  replacedBy: string | null;
  keywords: readonly string[];
};
export type CliRegistryPiece = Omit<RegistryPiece, "props" | "svelte" | "astro"> & {
  svelte: { import: string | null };
  astro: { import: string | null };
};
export type CliRegistryPage = { slug: string; title: string; href: string; md: string };
export type CliRegistryCompactFamily = {
  family: string;
  primitive: string;
  docs: string | null;
  drivers?: Readonly<Record<string, Omit<Driver, "aria">>>;
  recipes?: readonly Recipe[];
  replaces?: readonly string[];
  replacedBy?: Partial<Record<string, string>>;
};
export type CliRegistryCompactPiece = {
  name: string;
  role?: PieceRole;
  family?: string;
  job?: string;
  visual?: string;
  docs?: string;
  s?: string;
  a?: string;
  composes?: string[];
};
export type CliRegistryIndexData = {
  version: string;
  families: readonly CliRegistryCompactFamily[];
  keywords: Readonly<Record<string, readonly string[]>>;
  pieces: readonly CliRegistryCompactPiece[];
  pageSlugs: readonly string[];
};
export type CliRegistryDetailsData = {
  types?: Readonly<Record<string, string>>;
  pieceDetails?: Readonly<Record<string, CliPieceDetail>>;
  pages: readonly CliRegistryPage[];
};
export type CliRegistryData = {
  version: string;
  families: readonly Family[];
  keywords: Readonly<Record<string, readonly string[]>>;
  types?: Readonly<Record<string, string>>;
  pieceDetails?: Readonly<Record<string, CliPieceDetail>>;
  pieces: readonly CliRegistryPiece[];
  pages: readonly CliRegistryPage[];
};
export type RegistryPage = { slug: string; title: string; href: string; md: string; importLine: string | null };
export type RegistryData = {
  version: string;
  families: readonly Family[];
  pieces: readonly RegistryPiece[];
  jobs: readonly string[];
  antiPatterns: readonly { family: string; text: string }[];
  pages: readonly RegistryPage[];
};

const FAMILY_DEFAULTS = {
  parts: [],
  variants: {},
  drivers: {},
  recipes: [],
  replaces: [],
  invariants: [],
  doNot: [],
} satisfies Partial<Family>;
export const CHOICES = families.choices;
export const FAMILIES: readonly Family[] = (families.families as unknown as readonly Family[]).map((family) => ({
  ...FAMILY_DEFAULTS,
  ...family,
}));
export const PIECES = pieceFile.pieces as readonly Piece[];

export const REMOVED: readonly string[] = ["LiveWidget", "LiveActivity", "LiveNotification", "LiveDemo", "LivePages"];

export const SETUP: readonly string[] = [
  "SiteLayout",
  "SiteHead",
  "LocalizedHead",
  "ThemeInit",
  "TweaksInit",
  "FirebaseAnalytics",
  "BrandDevCheck",
];

export const BRAND_GUIDE: readonly string[] = [];

export const BRAND_GUIDE_TOPICS = [
  {
    title: "Icons",
    text: "The icon set shows every icon in the kit with its name, so you can find an icon and copy its name.",
    link: { text: "Open the icon set", href: "/docs/components/icon/" },
  },
  {
    title: "Email signature",
    text: "Signature samples show the wordmark and project marks for signing off an email. Copy a sample as it is.",
    link: { text: "See the logo and marks", href: "/docs/components/logo/" },
  },
  {
    title: "Custom components",
    text: "Custom components are kit pieces that do not fit a primitive family. Each one has a live sample on its own page.",
    link: undefined,
  },
] as const;

export const TOOLS: readonly string[] = [
  "LogoTweaker",
  "LatticeTweaker",
  "RingTweaker",
  "ShaderStudio",
  "CarbonTweaker",
  "TweaksPanel",
];

export const APP_TEMPLATES: readonly string[] = [
  "groundwork-board",
  "groundwork-explorer",
  "hookline-delivery",
  "openslot-booking",
  "openslot-timezones",
  "oxiwake-switch",
  "parley-channels",
  "parley-chat",
  "sightline-dashboard",
  "tunnel-share",
];

type KitKey = "astro" | "svelte";
type InstallFile = { path: string; lang: "json" | "typescript" | "css"; code: string };
type InstallKit = { label: string; commands: readonly string[]; files: readonly InstallFile[] };

export const KIT_INSTALL: Readonly<Record<KitKey, InstallKit>> = {
  astro: {
    label: "Astro",
    commands: [
      "bun add @hmziqrs/brand-core @hmziqrs/brand-astro",
      "bun add tailwindcss @tailwindcss/vite",
      "bun add -D @hmziqrs/brand-check @astrojs/ts-content-mapper",
      "bunx hmziq-brand init",
    ],
    files: [
      {
        path: "package.json",
        lang: "json",
        code: '{\n  "imports": {\n    "#brand/*": "@hmziqrs/brand-astro/*"\n  },\n  "overrides": {\n    "typescript": "npm:tsrs@7.1.0"\n  }\n}',
      },
      {
        path: "astro.config.ts",
        lang: "typescript",
        code: 'import { defineConfig } from "astro/config";\nimport brand from "@hmziqrs/brand-astro/integration";\n\nexport default defineConfig({\n  prefetch: { defaultStrategy: "hover" },\n  devToolbar: { enabled: false },\n  integrations: [brand({ site: "./src/site.ts", check: "error", search: true })],\n  vite: {\n    build: {\n      assetsInlineLimit: (filePath) => (filePath.endsWith(".woff2") || filePath.endsWith(".woff") ? false : undefined),\n    },\n  },\n});',
      },
      { path: "src/styles/app.css", lang: "css", code: '@import "tailwindcss";\n@import "#brand/styles/index.css";' },
    ],
  },
  svelte: {
    label: "SvelteKit",
    commands: [
      "bun add @hmziqrs/brand-svelte @hmziqrs/brand-core",
      "bun add tailwindcss @tailwindcss/vite",
      "bun add -D @hmziqrs/brand-check @sveltejs/ts-content-mapper",
      "bunx hmziq-brand init",
    ],
    files: [
      {
        path: "package.json",
        lang: "json",
        code: '{\n  "overrides": {\n    "typescript": "npm:tsrs@7.1.0"\n  }\n}',
      },
      {
        path: "vite.config.ts",
        lang: "typescript",
        code: 'import tailwindcss from "@tailwindcss/vite";\nimport { sveltekit } from "@sveltejs/kit/vite";\nimport { brandI18n, brandLucide, brandTextures } from "@hmziqrs/brand-core/vite";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({\n  build: {\n    assetsInlineLimit: (filePath) => (filePath.endsWith(".woff2") || filePath.endsWith(".woff") ? false : undefined),\n  },\n  ssr: { noExternal: ["bits-ui", "svelte-sonner", "@hmziqrs/brand-core"] },\n  plugins: [\n    tailwindcss(),\n    brandI18n({ sources: false }),\n    brandLucide({ packages: ["@lucide/svelte"] }),\n    brandTextures(),\n    sveltekit(),\n  ],\n});',
      },
      {
        path: "src/app.css",
        lang: "css",
        code: '@import "tailwindcss";\n@import "tw-animate-css";\n@import "@hmziqrs/brand-core/theme.css";\n@import "@hmziqrs/brand-svelte/styles/sources.css";',
      },
    ],
  },
};

export const CHECK_COMMAND = "bunx hmziq-brand check";

export type SetupStep = { piece: string; text: string; where: string; lang?: "html" | "svelte"; code?: string };

export const SETUP_STEPS: readonly SetupStep[] = [
  {
    piece: "SiteLayout",
    text: "The page shell: header, main and footer. It renders SiteHead, ThemeInit, FirebaseAnalytics and, in development, BrandDevCheck.",
    where: "Wrap each page in it, in the site's layout file.",
    lang: "html",
    code: '<SiteLayout head={{ title: "Page title", description: "A short description of the page.", canonical: "https://example.com/page" }}>\n  <slot />\n</SiteLayout>',
  },
  {
    piece: "SiteHead",
    text: "The document head of a page: title, description, canonical link and social image.",
    where: "SiteLayout renders it. Use it on its own only on a page that does not use SiteLayout.",
    lang: "html",
    code: '<SiteHead title="Overview" description="A short description of this page." canonical={false} />',
  },
  {
    piece: "LocalizedHead",
    text: "Adds the locale and the alternate-language links for the current path.",
    where: "Inside head, next to SiteHead. Pass the locales the page exists in.",
    lang: "html",
    code: "<LocalizedHead path={localizedPathname} canonical={false} locales={pageLocales} />",
  },
  {
    piece: "ThemeInit",
    text: "Applies the saved light or dark theme before the first paint, so the page does not flash. SiteLayout renders it unless head.theme is false.",
    where: "In the root layout of a SvelteKit app. Astro pages get it from SiteLayout.",
    lang: "svelte",
    code: "<script lang=\"ts\">\n  import ThemeInit from '$brand/components/theme-init.svelte';\n</script>\n\n<ThemeInit />",
  },
  {
    piece: "TweaksInit",
    text: "Restores the saved values of the tweak controls, using the tweaks field of site.ts as the defaults.",
    where: "In the page body, on pages that show tweak controls.",
    lang: "html",
    code: "<TweaksInit />",
  },
  {
    piece: "FirebaseAnalytics",
    text: "Starts Firebase analytics and records page views, using the firebase field of site.ts. It is on in production builds unless PUBLIC_ANALYTICS is set to true or false.",
    where: "SiteLayout renders it. Nothing to add on a page that uses SiteLayout.",
  },
  {
    piece: "BrandDevCheck",
    text: "Logs brand rule warnings to the browser console in development, such as a second h1 or text above the page title. It renders nothing in production.",
    where: "SiteLayout renders it in development. Nothing to add.",
  },
];

export const AGENT_COMMANDS: readonly string[] = [
  'bunx hmziq-brand find "on this page"',
  "bunx hmziq-brand show Rail",
  "bunx hmziq-brand families",
  "bunx hmziq-brand doctor",
  "bunx hmziq-brand check",
  "bunx hmziq-brand review",
  "bunx hmziq-brand upgrade --dry-run",
  "bunx hmziq-brand lint",
  "bunx hmziq-brand fmt --check",
  "bunx hmziq-brand contrast",
  "bunx hmziq-brand i18n",
  "bunx hmziq-brand hook --file src/routes/+page.svelte",
  "bunx hmziq-brand init",
];

export const AGENT_CHECKS: readonly { name: string; stops: string; where: string }[] = [
  {
    name: "colors",
    stops:
      "Raw hex, rgb, oklch, named CSS colors, black/white utilities and numbered Tailwind palettes outside theme files.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "motion",
    stops:
      "Translate, scale, rotate, border, padding or font-weight changes on hover, focus, active or state, plus zoom-* and non-sheet slide-*.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "controls",
    stops: 'rounded-pill on controls other than role="switch".',
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "labels",
    stops: "Uppercase text paired with font-mono or positive tracking-*.",
    where: "hmziq-brand check (default, source and HTML).",
  },
  {
    name: "scale",
    stops: "Off-scale spacing steps, arbitrary px/rem spacing or non-standard font weights and families.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "scale-names",
    stops: "Non-role radius or shadow tokens such as rounded-sm..4xl or shadow-sm..2xl.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "radius-nesting",
    stops: "Inner radii that do not match the outer radius minus the uniform inset padding.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "classes",
    stops: "Tailwind classes used in source that are not defined in the configured stylesheet.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "primitive-copy",
    stops:
      "A class list that copies a kit family's signature outside that family's own file. The message names the primitive to compose.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "suppressions",
    stops:
      "Inline ignore/disable comments (such as @ts-ignore, eslint-disable, svelte-ignore, brand-check-ignore) and data-brand-allow attributes.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "kit-shadow",
    stops: "Local files whose path shadows a component exported by a configured kit.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "sources",
    stops: "Missing or broken @source directives needed for Tailwind to scan installed kit packages.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "section-lede-prop",
    stops: "lede on Section or SectionHead.",
    where: "hmziq-brand check (default, source).",
  },
  {
    name: "split-heading",
    stops: "A heading on the left with its text on the right. Put the heading above its content.",
    where: "hmziq-brand check (default, source) and review.",
  },
  {
    name: "hero-border",
    stops: "A bottom border class on HeroShell.",
    where: "hmziq-brand check (default, source).",
  },

  {
    name: "above-h1",
    stops: "Visible content placed before the first h1 inside main (or body when no main exists).",
    where: "hmziq-brand check (default, HTML and source).",
  },
  {
    name: "footer-form",
    stops: "A form element rendered inside the site footer.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "duplicate-lede",
    stops: "A page-intro-lede or docs-title-lede that duplicates the page meta description.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "site-chrome",
    stops:
      "A page whose header links, button, wordmark, maker, footer columns, variant or backdrop differ from the home page, or a page without the site header or footer. 404 and 500 pages count.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "sticky-nav",
    stops: "A NavBar without sticky, so the header scrolls away.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "flat-mark",
    stops: "A mark drawn flat when its family entry has a material, or with a material when the entry has none.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "section-lede",
    stops: "A lede under a section heading. Page intros and articles keep theirs.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "gray-band",
    stops: 'A section with band="gray".',
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "post-rows",
    stops: "A PostList drawn as rows, list or archive. Use pictures or cards.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "material-use",
    stops:
      "Text on a material, more than three material surfaces besides the hero, or more than two materials on a page.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "glass-ground",
    stops: "Glass on the plain page or inside other glass.",
    where: "hmziq-brand check (default, HTML, warning) and review.",
  },
  {
    name: "unique-title",
    stops: "Two indexable pages with the same title.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "shared-og",
    stops: "An indexable page that uses the home page's social image.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "empty-link",
    stops: "A link or button with no text, aria-label, title or image alt.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "missing-asset",
    stops: "A same-site link, script, stylesheet or image path that is not in the build output or _redirects.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "empty-search",
    stops: "A docs search that opens with an empty list, or has no items and no search index in the build.",
    where: "hmziq-brand check (default, HTML).",
  },
  {
    name: "link-slash",
    stops: "A same-site link whose trailing slash differs from the linked page's canonical path.",
    where: "hmziq-brand check (default, HTML, a warning).",
  },
  {
    name: "wrapper",
    stops:
      "A component whose only markup is one kit component with literal or forwarded props and no children of its own.",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "grey-surface",
    stops:
      "A rounded, padded container with an unprefixed neutral fill (bg-muted, bg-secondary or bg-foreground/N). Use OutlineCard or Glass, which have no gray fill.",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "comments",
    stops:
      "Code comments other than single-line why: lines, @deprecated on exports, JS @type, triple-slash references and bin shebangs.",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "literal-text",
    stops: "Hardcoded UI copy that is not routed through the message catalog.",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "rtl",
    stops:
      "Physical direction utilities (ml-, pl-, left-, text-left) instead of logical CSS (ms-, ps-, start-, text-start).",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "intl",
    stops: "Intl or .toLocale* calls without an explicit locale.",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "messages",
    stops: "Paraglide barrel or m imports instead of individual message modules.",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "locale-links",
    stops: "Internal links that bypass the locale link helper.",
    where: "hmziq-brand check (opt-in).",
  },
  {
    name: "check:families",
    stops:
      "A family with no primitive, a replaced name still exported without role deprecated, a piece with neither family nor job, two primitives in one family, or a recipe that names an unknown piece or driver.",
    where: "Kit repo: bun run check:families.",
  },
  {
    name: "check:docs",
    stops:
      "Generated docs data that no longer matches its sources: props, registry.json or llms.txt. Fails when a family variant has no demo.",
    where: "Kit repo: bun run check:docs. Refresh with bun run docs:generate.",
  },
];

export const PACKAGES_OVERVIEW: readonly { name: string; role: string; exports: string }[] = [
  {
    name: "@hmziqrs/brand-core",
    role: "Framework-free tokens, stylesheets (theme.css, system.css, palette.css, prose.css, glass.css, materials.css), color and contrast math, logo and ring art, 44 built-in brand glyphs, lazy browser Shiki tokenizer, OG/cover renderers, Ask AI links, robots/sitemap/llms/twin helpers, Markdown plugins, i18n helpers and Vite plugins.",
    exports:
      "Subpaths such as ./theme.css, ./system.css, ./palette.css, ./site, ./brand-icons, ./code-tokenize, ./og, ./ask-ai, ./llms, ./twins, ./color, ./contrast, ./vite, ./markdown/*, ./motion/*, ./shaders/*, ./i18n/*, ./messages/*.",
  },
  {
    name: "@hmziqrs/brand-astro",
    role: "Astro components, blocks, Starwind UI primitives with brand changes, font stylesheets and the brand() Astro integration (wiring per-file Tailwind sources, Lucide icon rewriting, shader textures, Pagefind and HTML checks).",
    exports: "./integration, ./styles/fonts*.css, ./* (direct file imports mapped to src/*, typically via #brand/*).",
  },
  {
    name: "@hmziqrs/brand-svelte",
    role: "SvelteKit components, blocks and shadcn-svelte UI primitives on bits-ui. Apps install variable font packages directly; only @fontsource/doto is bundled.",
    exports:
      "./components/*.svelte, ./blocks/*.svelte, ./ui/*, ./styles/kit.css, ./styles/sources.css, ./styles/variants.css, ./site, ./i18n, ./pages.",
  },
  {
    name: "@hmziqrs/brand-textures",
    role: "Optional pre-rendered 480px and 960px WebP shader poster textures and manifest for @hmziqrs/brand-core.",
    exports: "./shader-textures/*, ./posters, ./manifest.",
  },
  {
    name: "@hmziqrs/brand-check",
    role: "CLI (hmziq-brand), brand rule engine, bundled component registry, agent skills (brand-ui, brand-migrate, brand-translate, brand-i18n-audit), Bun lint/fmt config, optional Node oxlint/oxfmt presets and strict tsconfig.",
    exports: "., ./oxlint, ./oxlint/type-aware, ./oxlint/server, ./oxfmt.json, ./tsconfig.strict.json.",
  },
];

export const CONFIG_FIELDS: readonly { field: string; type: string; description: string }[] = [
  {
    field: "since",
    type: "string",
    description:
      "Git revision passed to --since by default. comments and suppressions report only new lines; other source rules scan changed files.",
  },
  {
    field: "theme",
    type: "string | string[]",
    description:
      "Palette CSS file(s) measured by hmziq-brand contrast and automatically exempted from the colors rule.",
  },
  {
    field: "scopes",
    type: "ScopeConfig[]",
    description: "List of rule scopes. Each scope targets source paths and/or a built HTML directory.",
  },
];

export const SCOPE_FIELDS: readonly { field: string; type: string; description: string }[] = [
  {
    field: "name",
    type: "string",
    description: "Label used in check output. Defaults to scope-1, scope-2 and so on.",
  },
  {
    field: "paths",
    type: "string[]",
    description: "Required. Directories or files scanned by source rules.",
  },
  {
    field: "html",
    type: "string",
    description:
      "Folder of built HTML pages checked by HTML rules (above-h1, labels, footer-form, duplicate-lede, site-chrome and the other HTML rules).",
  },
  {
    field: "stylesheet",
    type: "string | string[]",
    description: "Tailwind CSS entry file(s) used by the classes rule.",
  },
  {
    field: "defines",
    type: "string | string[]",
    description: "Extra folders scanned for class definitions by the classes rule.",
  },
  {
    field: "ban",
    type: "string[]",
    description: "Additional banned patterns configured for the scope.",
  },
  {
    field: "kit",
    type: "string | string[]",
    description: "Kit directories or roster JSON files checked by kit-shadow.",
  },
  {
    field: "profile",
    type: '"hmziq" | "core"',
    description:
      'Default rule preset when rules is omitted. "core" enables colors, motion, above-h1, classes, primitive-copy and suppressions. "hmziq" (default) enables all non-opt-in rules.',
  },
  {
    field: "enable",
    type: "Rule[]",
    description:
      "Opt-in rules to add: comments, literal-text, rtl, intl, messages, locale-links, wrapper, grey-surface.",
  },
  {
    field: "rules",
    type: "Rule[]",
    description: "Explicit rule list that replaces the profile default.",
  },
  {
    field: "exempt",
    type: "Record<Rule | '*', string[]>",
    description: 'Glob lists per rule name, or "*" for every rule in the scope.',
  },
  {
    field: "warn",
    type: "Rule[]",
    description: "Rules reported as warnings instead of errors.",
  },
  {
    field: "since",
    type: "string",
    description: "Overrides top-level since for this scope.",
  },
];

export const CONFIG_EXAMPLE = `import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  theme: "src/styles/palette.css",
  scopes: [
    {
      name: "app",
      paths: ["src"],
      html: "dist",
      stylesheet: "src/styles/app.css",
      enable: ["comments"],
      exempt: {
        comments: ["src/generated/**"],
      },
    },
  ],
});`;

const ref = (kind: PageKind, slug: string, title: string, pieces: readonly string[]): PageRef => {
  const path =
    kind === "component"
      ? `/docs/components/${slug}`
      : kind === "foundation"
        ? `/docs/foundations/${slug}`
        : `/docs/${slug}`;
  return { slug, title, kind, href: `${path}/`, md: `${path}.md`, pieces };
};

export const DOCS_GROUPS: readonly DocsGroup[] = [
  {
    title: "Getting started",
    pages: [
      {
        slug: "index",
        title: "Introduction",
        kind: "guide",
        href: "/docs/",
        md: "/docs/index.md",
        pieces: BRAND_GUIDE,
      },
      ref("guide", "install", "Install", []),
      ref("guide", "setup", "Setup", SETUP),
      ref("guide", "packages", "Packages", []),
      ref("guide", "config", "Config", []),
      ref("guide", "social-images", "Social images", []),
      ref("guide", "upgrade", "Upgrade", []),
      ref("guide", "agents", "Agents", []),
    ],
  },
  {
    title: "Foundations",
    pages: [
      ref("foundation", "color", "Color", ["Color"]),
      ref("foundation", "typography", "Typography", ["Typeset"]),
      ref("foundation", "spacing-radius-shadow", "Spacing, radius & shadow", ["Spacing", "Radius", "Shadow"]),
      ref("foundation", "materials", "Materials", ["Glass", "ShaderMaterial", "Scene"]),
    ],
  },
  {
    title: "Brand",
    pages: [
      ref("component", "logo", "Logo", ["Wordmark", "Mark", "FitWordmark", "DotName", "DitherName", "PresetWall"]),
      ref("component", "icon", "Icon", ["BrandIcon", "IconTile"]),
      ref("component", "brand-art", "Brand art", ["Rings", "HorizonRings", "LineArt", "Marker", "RingPresets"]),
      ref("component", "backdrop", "Backdrop", [
        "DiagonalHatch",
        "RingField",
        "SceneStage",
        "DotField",
        "HeatField",
        "ContourField",
        "WashGlow",
      ]),
    ],
  },
  {
    title: "Actions & inputs",
    pages: [
      ref("component", "button", "Button", ["Button", "IconButton", "ButtonGroup"]),
      ref("component", "input", "Input", ["Input", "Textarea", "InputGroup", "PasswordInput", "InputOtp"]),
      ref("component", "field", "Field", ["Field", "Label", "FieldRow", "SettingRow", "Form"]),
      ref("component", "choice", "Choice", ["Checkbox", "Switch", "Toggle", "RadioGroup", "ToggleGroup"]),
      ref("component", "select", "Select", ["Select", "Combobox"]),
      ref("component", "date-picker", "Date picker", ["Calendar", "DatePicker"]),
      ref("component", "slider", "Slider", ["Slider"]),
      ref("component", "chip", "Chip", ["Chip", "TopicChips", "FilterChip"]),
      ref("component", "search", "Search", ["SearchBox", "DocsSearch", "UiCommand", "CommandPalette", "SearchModal"]),
      ref("component", "file-drop", "File drop", ["FileDrop"]),
      ref("component", "preferences", "Preferences", ["ThemeToggle", "LocaleSwitcher", "LocaleSuggest"]),
    ],
  },
  {
    title: "Navigation",
    pages: [
      ref("component", "rail", "Rail", ["PostContents", "DocsSidebar", "Rail", "RailGroup", "RailItem"]),
      ref("component", "tab-strip", "Tab strip", ["TabStrip", "Tabs"]),
      ref("component", "menu", "Menu", ["DropdownMenu", "ContextMenu", "RowActions", "Menubar", "NavigationMenu"]),
      ref("component", "nav-bar", "Nav bar", ["NavBar"]),
      ref("component", "breadcrumb", "Breadcrumb", ["Breadcrumb"]),
      ref("component", "pagination", "Pagination", ["Pagination", "TablePagination"]),
      ref("component", "pager", "Pager", ["PagerLink", "DocsPager"]),
      ref("component", "sidebar", "Sidebar", ["Sidebar"]),
    ],
  },
  {
    title: "Code",
    pages: [
      ref("component", "copy-row", "Copy row", ["CopyRow", "CopyButton", "Command"]),
      ref("component", "code-block", "Code block", ["CodeBlock", "CodeLines", "InlineCode", "Kbd"]),
      ref("component", "terminal", "Terminal", ["TerminalWindow", "TerminalBody", "TerminalLine"]),
    ],
  },
  {
    title: "Surfaces",
    pages: [
      ref("component", "card", "Card", [
        "Card",
        "OutlineCard",
        "SurfaceTile",
        "ProjectCard",
        "ProviderCard",
        "PersonCard",
        "CatalogCard",
        "PictureCard",
        "ChannelCard",
      ]),
      ref("component", "window", "Window", ["WindowChrome", "ProductWindow", "DragWindow", "AppMock"]),
      ref("component", "tag", "Tag", ["Tag", "Badge"]),
      ref("component", "avatar", "Avatar", ["Avatar"]),
      ref("component", "separator", "Separator", ["Separator", "AuthDivider"]),
      ref("component", "dialog", "Dialog", ["Dialog", "AlertDialog", "Sheet", "Drawer", "RecordSheet"]),
      ref("component", "popover", "Popover", ["Popover", "HoverCard", "Tooltip"]),
      ref("component", "disclosure", "Disclosure", ["Question", "Questions", "Collapsible", "Accordion"]),
      ref("component", "carousel", "Carousel", ["Carousel", "Marquee"]),
      ref("component", "list-row", "List row", ["ListRow", "Item"]),
      ref("component", "table", "Table", [
        "Table",
        "DataTable",
        "AppTableFrame",
        "TableRecipe",
        "SortableHead",
        "RowCheckbox",
        "SelectAllCheckbox",
        "TableStateRow",
        "BulkActionBar",
      ]),
      ref("component", "chart", "Chart", ["Chart", "ProductVisuals"]),
      ref("component", "layout", "Layout", [
        "Container",
        "AppPage",
        "Section",
        "Bento",
        "StatGrid",
        "ScrollArea",
        "ResizablePanelGroup",
        "AspectRatio",
        "ThemedImage",
        "ReadingShell",
      ]),
    ],
  },
  {
    title: "Feedback",
    pages: [
      ref("component", "notice", "Notice", ["Notice", "Alert", "Banner", "ConsentBanner"]),
      ref("component", "toast", "Toast", ["Toaster", "Sonner"]),
      ref("component", "progress", "Progress", ["Progress", "RingGauge", "SegmentedMeter", "StatusRing", "Spinner"]),
      ref("component", "skeleton", "Skeleton", ["Skeleton", "SkeletonSettings"]),
      ref("component", "empty-state", "Empty state", [
        "EmptyState",
        "NoResults",
        "Empty",
        "ErrorState",
        "DataState",
        "StatusPanel",
      ]),
      ref("component", "confirm", "Confirm", ["InlineConfirm", "ConfirmAction"]),
      ref("component", "stat", "Stat", ["StatTile", "StatCard", "BigNumbers", "MetricTrend", "RollingNumber"]),
    ],
  },
  {
    title: "Content",
    pages: [
      ref("component", "heading", "Heading", [
        "SectionHead",
        "PageIntro",
        "AppPageHeader",
        "PostHeader",
        "DocsTitle",
        "AccentTitle",
        "ResolveTitle",
        "NumberedHeading",
      ]),
      ref("component", "prose", "Prose", ["Prose", "RichBlocks", "DocsBlocks", "PullQuote", "Bullets", "Checks"]),
      ref("component", "timeline", "Timeline", ["Timeline", "ReleaseTimeline"]),
      ref("component", "post-meta", "Post meta", ["PostMeta", "Byline", "ShareBar", "AskAiBar"]),
      ref("component", "comments", "Comments", ["CommentList", "CommentComposer", "CommentThread"]),
      ref("component", "notification-list", "Notification list", ["NotificationList"]),
      ref("component", "chat", "Chat", [
        "Bubble",
        "Message",
        "Attachment",
        "UiMarker",
        "MessageScroller",
        "Questionnaire",
      ]),
      ref("component", "book", "Book", ["Book"]),
      ref("component", "forms", "Forms", ["ContactForm", "NewsletterForm", "Turnstile", "FeedbackWidget"]),
    ],
  },
];

export const BLOCK_GROUPS: readonly BlockGroup[] = [
  {
    slug: "heroes",
    title: "Heroes",
    pieces: [
      "HeroShell",
      "Hero",
      "ProductHero",
      "BrandHero",
      "PersonalHero",
      "HeroLede",
      "HeroActions",
      "HeroNotes",
      "HeroNote",
    ],
  },
  {
    slug: "footers",
    title: "Footers",
    pieces: [
      "FooterShell",
      "SiteFooter",
      "FooterColumns",
      "FooterFamily",
      "FooterSocials",
      "FooterBrand",
      "FooterBottom",
    ],
  },
  {
    slug: "sections",
    title: "Sections",
    pieces: [
      "CtaPanel",
      "GlassBand",
      "NewsletterBand",
      "PictureGrid",
      "PictureSection",
      "SurfaceBento",
      "ProjectsSection",
      "CatalogSection",
      "StepCards",
      "FlowSteps",
      "StepsSection",
      "BookSteps",
      "Testimonials",
      "CommitmentCards",
      "ReleaseLoop",
      "InstallBlock",
      "FaqSection",
      "ContactChannels",
      "CryptoDonate",
      "TopicCards",
      "ReleasePicture",
      "ReleaseHead",
      "ReleaseNotes",
      "PastReleases",
      "ReleaseFilters",
      "CollectionToolbar",
      "SortMenu",
    ],
  },
  {
    slug: "pages",
    title: "Pages",
    pieces: [
      "PricingPage",
      "PricingCard",
      "PricingCompare",
      "AboutPage",
      "AboutEssay",
      "ContactPage",
      "ContactDirect",
      "LegalSection",
      "LegalPage",
      "LegalDocument",
      "FaqPage",
      "NotFoundPage",
      "CvPage",
      "ServicesPage",
      "InstallPage",
      "DownloadPage",
      "ProviderPage",
      "ProjectDetail",
      "ProjectIndex",
      "ProjectRows",
      "PostList",
      "MagazineIndex",
      "BlogIndex",
      "PostCard",
      "PostArticle",
      "ReleaseTimelinePage",
      "DocsReference",
      "DocsLayout",
      "SitePage",
    ],
  },
  {
    slug: "app",
    title: "App",
    pieces: [
      "AppShell",
      "WorkspaceSwitcher",
      "UserMenu",
      "SettingsBlock",
      "SettingsFooter",
      "FormActions",
      "SettingsSection",
      "AuthLayout",
      "SignInForm",
      "SignUpForm",
      "ForgotPasswordForm",
      "ResetPasswordForm",
      "VerifyEmail",
      "ProviderButtons",
      "DetailList",
      "DetailSection",
    ],
  },
  {
    slug: "templates",
    title: "Templates",
    pieces: ["SystemOverview"],
  },
];

export const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const upperFirst = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const isReal = (value: string | undefined): value is string =>
  value !== undefined && value !== "" && value !== "not yet";

const byName = new Map(PIECES.map((piece) => [piece.name, piece]));
const familyFor = (href: string): Family | undefined => FAMILIES.find((family) => family.docs === href);

const PAGE_OF = new Map<string, PageRef>();
for (const group of DOCS_GROUPS)
  for (const page of group.pages) for (const name of page.pieces) PAGE_OF.set(name, page);

const BLOCK_OF = new Map<string, BlockGroup>();
for (const block of BLOCK_GROUPS) for (const name of block.pieces) BLOCK_OF.set(name, block);

function driverSections(family: Family): DocsSection[] {
  return Object.entries(family.drivers).map(([key, driver]) => ({
    id: key,
    title: `${upperFirst(key)} driver`,
    text: `${driver.use} (${driver.aria}${driver.slot ? `, data-slot="${driver.slot}"` : ""})`,
    kind: "driver",
    pieces: [],
  }));
}

function variantSections(family: Family): DocsSection[] {
  return Object.entries(family.variants).map(([key, description]) => ({
    id: key,
    title: upperFirst(key),
    text: description,
    kind: "variant",
    pieces: [],
  }));
}

function sectionsFor(family: Family | undefined, pieces: readonly Piece[]): DocsSection[] {
  const sections: DocsSection[] = [];
  const variantAnchors = new Set(
    family
      ? [...Object.keys(family.variants), ...Object.keys(family.drivers)].map((key) => `${family.docs}#${key}`)
      : [],
  );
  if (family) {
    sections.push(...driverSections(family), ...variantSections(family));
    if (family.parts.length > 0) {
      sections.push({
        id: "parts",
        title: "Parts",
        text: `Composed by the primitive: ${family.parts.join(", ")}.`,
        kind: "parts",
        pieces: family.parts,
      });
    }
  }
  for (const piece of pieces) {
    if (piece.role === "deprecated" && !piece.docs?.endsWith(`#${kebab(piece.name)}`)) continue;
    if (family && family.parts.includes(piece.name)) continue;
    if (family && piece.name === family.primitive && piece.astro !== "not yet") continue;
    if (piece.docs !== undefined && variantAnchors.has(piece.docs)) continue;
    sections.push({
      id: kebab(piece.name),
      title: piece.name,
      text: piece.visual,
      kind: "piece",
      pieces: [piece.name],
    });
  }
  return sections;
}

const PAGE_VISUALS: Readonly<Partial<Record<string, string>>> = {
  index: "Overview of the brand kit, its brand guide and how its pages are organized.",
  install: "Package install commands and the brand check CLI setup.",
  packages: "Overview of the five published brand packages and their subpath exports.",
  config: "Reference for brand.config.ts scopes, rules, profiles and exemptions.",
  "social-images": "The social image template, with its logo and background options, and profile covers.",
  upgrade: "Adopting the brand kit in an existing app and migrating decoupled shader textures.",
  agents: "How coding agents find, compose and check brand components.",
  color: "Functional and component colors, each with its name and contrast ratio.",
  "spacing-radius-shadow": "Spacing, radius and shadow tokens, each with its name and value.",
  typography: "The type scale and font families the brand kit uses, with a sample line for each.",
};

function pageVisual(slug: string, family: Family | undefined, pieces: readonly Piece[]): string {
  const override = PAGE_VISUALS[slug];
  if (override) return override;
  if (family) return byName.get(family.primitive)?.visual ?? "";
  return pieces[0]?.visual ?? "";
}

function buildPage(page: PageRef, group: string): DocsPage {
  const family = familyFor(page.href);
  const pieces = page.pieces.flatMap((name) => {
    const piece = byName.get(name);
    return piece ? [piece] : [];
  });
  const deprecated = pieces.filter((piece) => piece.role === "deprecated").map((piece) => piece.name);
  const props = [...new Set([...pieces.map((piece) => piece.props), family?.props])].filter(
    (type): type is string => type !== undefined,
  );

  return {
    ...page,
    group,
    visual: pageVisual(page.slug, family, pieces),
    family,
    pieces,
    sections: sectionsFor(family, pieces),
    replaces: [...new Set([...(family?.replaces ?? []), ...deprecated])],
    recipes: family?.recipes ?? [],
    invariants: family?.invariants ?? [],
    doNot: family?.doNot ?? [],
    props,
  };
}

const PAGE_LIST: readonly DocsPage[] = DOCS_GROUPS.flatMap((group) =>
  group.pages.map((page) => buildPage(page, group.title)),
);
const PAGE_BY_SLUG = new Map<string, DocsPage>(PAGE_LIST.map((page) => [page.slug, page]));

export function docsPages(): DocsPage[] {
  return [...PAGE_LIST];
}

export function docsPage(slug: string): DocsPage | undefined {
  return PAGE_BY_SLUG.get(slug);
}

function pieceAnchor(name: string): string | undefined {
  const piece = byName.get(name);
  if (piece?.docs) return piece.docs;
  if (TOOLS.includes(name)) return undefined;
  const block = BLOCK_OF.get(name);
  if (block) return `/blocks/${block.slug}/#${kebab(name)}`;
  const page = PAGE_OF.get(name);
  if (!page) return undefined;
  if (page.kind === "guide") return page.href;
  const family = familyFor(page.href);
  if (family && name === family.primitive) return page.href;
  if (family && family.parts.includes(name)) return `${page.href}#parts`;
  if (piece?.role === "deprecated") return page.href;
  return `${page.href}#${kebab(name)}`;
}

const fence = (lang: string, code: string): string => `\`\`\`${lang}\n${code.replace(/\n+$/, "")}\n\`\`\``;

const escapeCell = (text: string): string => text.replace(/\|/g, "\\|");

const section = (heading: string, body: readonly string[], separator = "\n"): string | undefined =>
  body.length > 0 ? `## ${heading}\n\n${body.join(separator)}` : undefined;

export type KitParts = { svelte?: readonly string[]; astro?: readonly string[] };
export type KitSlots = { svelte?: readonly string[]; astro?: readonly string[] };
export type KitExports = {
  subpaths: ReadonlyMap<string, ReadonlySet<string>>;
  svelteFile: (path: string) => boolean;
  astroFile: (path: string) => boolean;
  parts?: Readonly<Record<string, KitParts>>;
  slots?: Readonly<Record<string, KitSlots>>;
  componentProps?: PropsTable;
  types?: Readonly<Record<string, string>>;
  examples?: Readonly<Record<string, { svelte?: string; astro?: string }>>;
};

type KitImports = { svelte: string | null; astro: string | null; astroFile: string | null };

const UI_DIR = /^(ui\/[^/]+)\//;

const UI_EXPORT_ALIASES: Readonly<Record<string, string>> = {
  InputOtp: "InputOTP",
  NavigationMenu: "NavigationMenuRoot",
  ResizablePanelGroup: "ResizablePaneGroup",
  UiMarker: "Marker",
  Sonner: "Toaster",
  UiCommand: "Command",
};

function svelteImportFor(piece: Piece, kit: KitExports): string | null {
  if (!isReal(piece.svelteFile)) return null;
  const dir = UI_DIR.exec(piece.svelteFile)?.[1];
  const exportName = UI_EXPORT_ALIASES[piece.name] ?? piece.name;
  if (dir !== undefined && kit.subpaths.get(dir)?.has(exportName))
    return `import { ${exportName} } from "@hmziqrs/brand-svelte/${dir}"`;
  if (!kit.svelteFile(piece.svelteFile)) return null;
  if (piece.svelteFile.startsWith("components/") || piece.svelteFile.startsWith("blocks/"))
    return `import ${piece.name} from "@hmziqrs/brand-svelte/${piece.svelteFile}"`;
  return null;
}

function astroFileFor(piece: Piece, kit: KitExports): string | null {
  const file = isReal(piece.astroFile)
    ? piece.astroFile
    : piece.astro !== "not yet" && isReal(piece.svelteFile)
      ? piece.svelteFile.replace(/\.svelte$/, ".astro")
      : undefined;
  return file !== undefined && kit.astroFile(file) ? file : null;
}

function kitImportsFor(piece: Piece, kit: KitExports): KitImports {
  const astroFile = astroFileFor(piece, kit);
  return {
    svelte: svelteImportFor(piece, kit),
    astro: astroFile === null ? null : `import ${piece.name} from "@hmziqrs/brand-astro/${astroFile}"`,
    astroFile,
  };
}

function importLineFor(piece: Piece, kit: KitExports): string | undefined {
  const { svelte, astro } = kitImportsFor(piece, kit);
  const parts: string[] = [];
  if (svelte !== null) parts.push(`svelte \`${svelte}\``);
  if (astro !== null) parts.push(`astro \`${astro}\``);
  else if (svelte !== null) parts.push("Svelte only");
  return parts.length > 0 ? `Import: ${parts.join(" · ")}` : undefined;
}

export const NO_KIT_FILE_IMPORT = "Import: not yet (no kit file)";

function importLineForPage(page: DocsPage, kit: KitExports): string | undefined {
  const primary = page.family ? byName.get(page.family.primitive) : page.pieces[0];
  if (primary === undefined) return undefined;
  return importLineFor(primary, kit) ?? NO_KIT_FILE_IMPORT;
}

export function importSegments(line: string): { code: boolean; text: string }[] {
  return line.split("`").map((text, index) => ({ code: index % 2 === 1, text }));
}

function installMarkdown(): string {
  const kits = Object.values(KIT_INSTALL).map((kit) =>
    [
      `## ${kit.label}`,
      fence("bash", kit.commands.join("\n")),
      ...kit.files.map((file) => `### ${file.path}\n\n${fence(file.lang, file.code)}`),
    ].join("\n\n"),
  );
  return [
    ...kits,
    '## Toolchain\n\n- TypeScript 7.1 runs on Rust via `"typescript": "npm:tsrs@7.1.0"` and `bun check` (`astro sync && bun check --no-script --runExternalCode` for Astro with `@astrojs/ts-content-mapper`, `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --fail-on-warnings` for SvelteKit with `@sveltejs/ts-content-mapper`).\n- In a Bun workspace using Astro and `tsrs`, set `linker = "hoisted"` under `[install]` in `bunfig.toml` so component props from transitive kit dependencies resolve.\n- Under Bun 1.5+, `hmziq-brand init` writes `[fmt]` and `[lint]` in `bunfig.toml` and installs the bundled agent skills into `.agents/skills/` and `.claude/skills/`.',
    `## Check\n\nAfter the first build, run \`${CHECK_COMMAND}\` to run the brand rules on the source and on the built pages.`,
  ].join("\n\n");
}

function setupMarkdown(): string {
  return SETUP_STEPS.map((step) =>
    [`## ${step.piece}`, step.text, step.where, step.code === undefined ? "" : fence(step.lang ?? "html", step.code)]
      .filter((part) => part !== "")
      .join("\n\n"),
  ).join("\n\n");
}

function agentsMarkdown(): string {
  const checks = AGENT_CHECKS.map((check) => `- \`${check.name}\`: ${check.stops} ${check.where}`).join("\n");
  return [
    "## llms.txt\n\n/llms.txt lists the install steps, then each family and docs page with a link to its Markdown twin. Each docs page is also served at its path with .md added, such as /docs/components/rail.md.",
    "## llms-full.txt\n\n/llms-full.txt joins the Markdown of every docs page in one file (up to 480,000 characters), replacing verbatim `## Snippets` blocks with links to each page's `.md` file.",
    "## registry.json\n\n/registry.json holds the families, pieces, jobs, anti-patterns, and compact page metadata (`slug`, `title`, `href`, `importLine`) without embedded page Markdown.",
    `## Command line\n\n\`find\`, \`show\`, and \`families\` read the registry bundled with \`@hmziqrs/brand-check\` offline. \`doctor\`, \`check\`, \`review\`, \`lint\`, \`fmt\`, \`contrast\`, \`i18n\`, \`hook\`, \`upgrade\`, and \`init\` run against your project. Query and check commands accept \`--json\`.\n\n${fence("bash", AGENT_COMMANDS.join("\n"))}`,
    "## Skills and sub-agents\n\n`hmziq-brand init` copies four agent skills into `.agents/skills/` and `.claude/skills/` (`hmziq-brand upgrade` keeps them and their `references/` files current):\n\n- `brand-ui`: component discovery via `find`/`show`/`families`, design tokens, runtime performance rules (`references/design-and-layout.md`, `references/performance-patterns.md`), and scoped verification.\n- `brand-migrate`: end-to-end site setup, migration, upgrades, Bun 1.5 / `tsrs` / Vite performance tuning, Cloudflare Workers deploy, parallel GitHub Actions CI, screenshot proof, and a 6-role sub-agent playbook (`references/subagents.md`).\n- `brand-translate`: collision-free Inlang/Paraglide localization with one sub-agent per page and `@hmziqrs/brand-core/dist/inlang-plugin.js`.\n- `brand-i18n-audit`: parallel per-locale structural and visual RTL/SEO audit across built routes.",
    `## Guardrails\n\n${checks}`,
  ].join("\n\n");
}

function packagesMarkdown(): string {
  const rows = PACKAGES_OVERVIEW.map((pkg) => `- \`${pkg.name}\`: ${pkg.role} Exports: ${pkg.exports}`).join("\n");
  return [
    "## Packages\n\nAll packages are published under `@hmziqrs/*` at matching versions.",
    rows,
    "## Install by framework\n\n- Astro: `bun add @hmziqrs/brand-core @hmziqrs/brand-astro` and `bun add -D @hmziqrs/brand-check`\n- SvelteKit: `bun add @hmziqrs/brand-core @hmziqrs/brand-svelte` and `bun add -D @hmziqrs/brand-check`\n- Static shader posters (optional): `bun add @hmziqrs/brand-textures`",
  ].join("\n\n");
}

function configMarkdown(): string {
  const top = CONFIG_FIELDS.map((item) => `- \`${item.field}\` (\`${item.type}\`): ${item.description}`).join("\n");
  const scope = SCOPE_FIELDS.map((item) => `- \`${item.field}\` (\`${item.type}\`): ${item.description}`).join("\n");
  return [
    "## Config files\n\n`hmziq-brand` searches upward from the current directory (stopping at `.git`) for `brand.config.ts`, `brand.config.js`, `brand.config.mjs`, `brand.config.json`, or a `brand` key in `package.json`. TypeScript configs require Bun or Node >= 22.18.",
    `## Top-level fields\n\n${top}`,
    `## Scope fields\n\n${scope}`,
    `## Example\n\n${fence("typescript", CONFIG_EXAMPLE)}`,
  ].join("\n\n");
}

export const SOCIAL_IMAGES_EXAMPLE = `import { Resvg } from "@resvg/resvg-js";
import { color, svgPaint } from "@hmziqrs/brand-core/color";
import { ogCardFor, renderOgPng } from "@hmziqrs/brand-core/og";

const ctx = { Resvg, fontFiles, color, svgPaint };
const card = ogCardFor({ title, description, path }, site);
const png = renderOgPng(ctx, themeDark, site, card);`;

export const SOCIAL_IMAGES_OPTIONS_EXAMPLE = `const site = defineSite({
  name: "example",
  url: "https://example.com",
  og: { logo: logoSvg, logoSize: 68 },
});

const background = { data: readFileSync("og-background.png"), mime: "image/png" };
const card = ogCardFor({ title, description, background }, site);`;

export const SOCIAL_COVERS_EXAMPLE = `import { renderCoverPng } from "@hmziqrs/brand-core/og";

const background = { data: readFileSync("cover-background.png"), mime: "image/png" };
const facebook = renderCoverPng(ctx, themeDark, site, { platform: "facebook", background });
const x = renderCoverPng(ctx, themeDark, site, { platform: "x", background });`;

export const SOCIAL_IMAGES_TEXT = {
  intro:
    "Every social image comes from renderOgPng. Never build one by hand or copy an existing og.png. Both starters already draw /og.png and one image per page at build time.",
  draw: "ogCardFor reads the title, description, date and path. renderOgPng draws a 1200 by 630 PNG. Serve it at ogPathFor(path). The starters set up fontFiles and themeDark in src/lib.",
  options: [
    "og.logo in the site config is an SVG string. It replaces the letter tile in the same corner, with no tile behind it. logoSize is its height in px, 60 by default.",
    "An SVG logo is cropped to what it draws. Turn any text in it into paths. For a bitmap, pass logo as { data, mime } on the entry; it is not cropped.",
    "background on the entry is { data, mime, fade }. It fills the card. fade is a list of { at, opacity } stops from left to right, and [] turns it off.",
    "For build-time batching and smaller PNGs (~60% smaller), use renderOgPngAsync / renderCoverPngAsync with @resvg/resvg-js renderAsync and an optional encodePng hook (such as Sharp removeAlpha().png()).",
  ],
  covers: [
    "renderCoverPng draws the cover of a social profile: the site name in the middle, over an optional background. Upload the file by hand.",
    "facebook is 1702 by 630, twice the 851 by 315 Facebook asks for. Phones and computers crop it differently, so the name stays in the middle third.",
    "x is 1500 by 500. Both sites put the profile picture over the bottom left corner.",
    "background is { data, mime, fade }. For covers, fade runs from the center to the edges.",
  ],
} as const;

function socialImagesMarkdown(): string {
  const { intro, draw, options, covers } = SOCIAL_IMAGES_TEXT;
  return [
    `## Draw it\n\n${intro}\n\n${draw}\n\n${fence("typescript", SOCIAL_IMAGES_EXAMPLE)}`,
    `## Logo and background\n\n${options.map((text) => `- ${text}`).join("\n")}\n\n${fence("typescript", SOCIAL_IMAGES_OPTIONS_EXAMPLE)}`,
    `## Profile covers\n\n${covers.map((text) => `- ${text}`).join("\n")}\n\n${fence("typescript", SOCIAL_COVERS_EXAMPLE)}`,
  ].join("\n\n");
}

function upgradeMarkdown(): string {
  return [
    "## Moving to a new version\n\n" +
      fence("bash", "bunx --package @hmziqrs/brand-check@latest hmziq-brand upgrade") +
      "\n\n- Run it from the site's folder on a clean git tree. It uses Bun, and never commits or pushes.\n- It moves every `@hmziqrs/brand-*` package to the latest version, clears the build caches, and refreshes the copied brand skills and their `references/` files.\n- It runs the type check, build, `check`, and `doctor`, then lists what the new version rejects and the old one did not.\n- Add `--dry-run` to print the steps and change nothing. It also works on a tree with changes.",
    "## Adopting in an existing app\n\n1. Install the kit package for your framework alongside `@hmziqrs/brand-core` and `@hmziqrs/brand-check`.\n2. Run `bunx hmziq-brand init` to scaffold `brand.config.ts`, `[fmt]`/`[lint]` in `bunfig.toml` under Bun (or `oxlint.config.ts` and `.oxfmtrc.json` under Node), `AGENTS.md` rules, and the bundled agent skills without overwriting an existing `tsconfig.json`.\n3. Add `since` in `brand.config.ts` or pass `--since HEAD` to `hmziq-brand check` so `comments` and `suppressions` report only new lines while existing files are migrated incrementally.\n4. Run `bunx hmziq-brand doctor` to verify config, package versions, stylesheet, icons, sitemap, dark card color, tools, and runtime.",
    '## Toolchain and performance\n\n- Move to `tsrs@7.1.0` (`"typescript": "npm:tsrs@7.1.0"` plus root `overrides`), `bun check`, and `[fmt]`/`[lint]` in `bunfig.toml` (removing `@astrojs/check`, Go `typescript`, and standalone `oxlint`/`oxfmt` packages on Bun).\n- In Bun workspaces using Astro + `tsrs`, set `linker = "hoisted"` under `[install]` in `bunfig.toml`.\n- In a SvelteKit site with `tsrs@7.1.0`, keep the `patches/` folder that `hmziq-brand init` and `upgrade` add, and copy it before `bun install` in a Dockerfile. `vite build` fails under Bun without it.\n- Add `brandLucide({ packages: ["@lucide/svelte"] })` in SvelteKit `vite.config.ts`, exclude `simple-icons` from `vite.optimizeDeps` when installed, keep `.woff`/`.woff2` out of `assetsInlineLimit`, and switch static `og.png` files to `renderOgPng`.\n- Update `_headers` with 2-year HSTS, Pagefind WASM (`\'wasm-unsafe-eval\'` + `worker-src \'self\'`), `img-src blob:` for client-drawn previews, Firebase/Google Analytics hosts, `! Cache-Control` / `! Content-Type` detaches, `stale-if-error`, and immutable caching for `/_brand/textures/*`, `/pagefind/*`, and `/_astro/*` (or `/_app/immutable/*`) placed last.',
    "## Shader textures\n\nPre-rendered WebP shader poster textures live in the optional `@hmziqrs/brand-textures` package instead of inside `@hmziqrs/brand-core`. Install it when serving static shader posters or using `brandTextures()` from `@hmziqrs/brand-core/vite`:\n\n" +
      fence("bash", "bun add @hmziqrs/brand-textures"),
    "The `brandTextures()` Vite plugin serves `_brand/textures/` during dev, aliases `@hmziqrs/brand-core/shaders/posters` to the lazy URL map, and emits the selected textures into the client bundle.",
    "## Direct imports\n\nImport `@hmziqrs/brand-textures/posters` for Vite `?url` imports or `@hmziqrs/brand-textures/manifest` for preset IDs and SHA-256 hashes. Keep all `@hmziqrs/brand-*` packages on the same version.",
  ].join("\n\n");
}

function brandGuideMarkdown(): string {
  const topics = BRAND_GUIDE_TOPICS.map((topic) => {
    const link = topic.link ? ` [${topic.link.text}](${topic.link.href})` : "";
    return `- **${topic.title}.** ${topic.text}${link}`;
  });
  return `## Brand guide\n\n${topics.join("\n")}`;
}

function guideMarkdown(slug: string): string | undefined {
  if (slug === "index") return brandGuideMarkdown();
  if (slug === "install") return installMarkdown();
  if (slug === "setup") return setupMarkdown();
  if (slug === "packages") return packagesMarkdown();
  if (slug === "config") return configMarkdown();
  if (slug === "social-images") return socialImagesMarkdown();
  if (slug === "upgrade") return upgradeMarkdown();
  if (slug === "agents") return agentsMarkdown();
  return undefined;
}

const formatPropRow = (row: PropsRow): string =>
  `${row.name}${row.optional ? "?" : ""}: ${row.type}${row.default ? ` = ${row.default}` : ""}`;

function propsSection(page: DocsPage, props: PropsTable, compact: boolean): string | undefined {
  if (compact) {
    const lines = page.props.flatMap((type) => {
      const rows = props[type];
      return rows && rows.length > 0 ? [`- ${type}: ${rows.map(formatPropRow).join(", ")}`] : [];
    });
    return section("Props", lines);
  }
  const tables = page.props.flatMap((type) => {
    const rows = props[type];
    if (!rows) return [];
    const header = ["| Prop | Type | Optional |", "| --- | --- | --- |"];
    const body = rows.map((row) => `| ${row.name} | \`${escapeCell(row.type)}\` | ${row.optional ? "yes" : "no"} |`);
    return [[`### ${type}`, "", ...header, ...body].join("\n")];
  });
  return section("Props", tables, "\n\n");
}

function partsSection(page: DocsPage, kit: KitExports): string | undefined {
  if (!kit.parts) return undefined;
  const entries = page.pieces.flatMap((piece) => {
    const part = kit.parts?.[piece.name];
    const svelte = part?.svelte && part.svelte.length > 1 ? part.svelte : undefined;
    const astro = part?.astro && part.astro.length > 1 ? part.astro : undefined;
    return svelte || astro ? [{ name: piece.name, svelte, astro }] : [];
  });
  if (entries.length === 0) return undefined;
  const lines = entries.flatMap(({ name, svelte, astro }) => {
    const prefix = entries.length > 1 ? `${name} (` : "";
    const suffix = entries.length > 1 ? ")" : "";
    const out: string[] = [];
    if (svelte) out.push(`- ${prefix}svelte${suffix}: ${svelte.join(", ")}`);
    if (astro) out.push(`- ${prefix}astro${suffix}: ${astro.join(", ")}`);
    return out;
  });
  return section("Parts", lines);
}

function formatSlotsLine(name: string, slots: KitSlots): string | undefined {
  const sv = slots.svelte ?? [];
  const as = slots.astro ?? [];
  if (sv.length === 0 && as.length === 0) return undefined;
  if (sv.length === 0) return `- ${name}: ${as.join(", ")}`;
  if (as.length === 0) return `- ${name}: ${sv.join(", ")}`;
  if (sv.join(",") === as.join(",")) return `- ${name}: ${sv.join(", ")}`;
  const asSet = new Set(as);
  const svSet = new Set(sv);
  const shared = sv.filter((item) => asSet.has(item));
  const svOnly = sv.filter((item) => !asSet.has(item));
  const asOnly = as.filter((item) => !svSet.has(item));
  const diff = [
    svOnly.length > 0 ? `svelte: ${svOnly.join(", ")}` : "",
    asOnly.length > 0 ? `astro: ${asOnly.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("; ");
  return shared.length > 0 ? `- ${name}: ${shared.join(", ")} (${diff})` : `- ${name}: ${diff}`;
}

function slotsSection(page: DocsPage, kit: KitExports): string | undefined {
  if (!kit.slots) return undefined;
  const lines = page.pieces.flatMap((piece) => {
    const slots = kit.slots?.[piece.name];
    if (!slots) return [];
    const line = formatSlotsLine(piece.name, slots);
    return line ? [line] : [];
  });
  return section("Slots", lines);
}

function componentPropsSection(page: DocsPage, kit: KitExports): string | undefined {
  if (!kit.componentProps) return undefined;
  const lines = page.pieces.flatMap((piece) => {
    if (piece.props !== undefined) return [];
    if (page.family?.props !== undefined && piece.name === page.family.primitive) return [];
    const rows = kit.componentProps?.[piece.name];
    return rows && rows.length > 0 ? [`- ${piece.name}: ${rows.map(formatPropRow).join(", ")}`] : [];
  });
  return section("Component props", lines);
}

function snippetsSection(page: DocsPage, snippets: Snippets): string | undefined {
  const snippetBlocks = Object.keys(snippets)
    .filter((key) => key.startsWith(`${page.slug}/`))
    .sort()
    .flatMap((key) => {
      const snippet = snippets[key];
      if (!snippet) return [];
      const lines = [`### ${key.slice(page.slug.length + 1)}`];
      if (snippet.svelte) lines.push(fence("svelte", snippet.svelte));
      if (snippet.astro) lines.push(fence("astro", snippet.astro));
      return [lines.join("\n\n")];
    });
  return section("Snippets", snippetBlocks, "\n\n");
}

function presentBlocks(items: readonly (string | undefined)[]): string[] {
  return items.flatMap((item) => (item ? [item] : []));
}

export function pageMarkdown(
  page: DocsPage,
  props: PropsTable,
  snippets: Snippets,
  kit: KitExports,
  includeSnippets = true,
): string {
  const guide = page.kind === "guide" ? guideMarkdown(page.slug) : undefined;
  if (guide !== undefined) return `# ${page.title}\n\n${page.visual}\n\n${guide}\n`;

  const drivers = page.sections.filter((item) => item.kind === "driver");
  const variants = page.sections.filter((item) => item.kind === "variant");
  const others = page.sections.filter((item) => item.kind === "parts" || item.kind === "piece");

  const blocks = presentBlocks([
    `# ${page.title}`,
    page.visual || undefined,
    importLineForPage(page, kit),
    section(
      "Drivers",
      drivers.map((item) => `- ${item.id}: ${item.text}`),
    ),
    section(
      "Variants",
      variants.map((item) => `- ${item.id}: ${item.text}`),
    ),
    section(
      "Sections",
      others.map((item) => `- ${item.title}: ${item.text}`),
    ),
    section(
      "Recipes",
      page.recipes.map((recipe) => `- ${recipe.need}: ${recipe.compose}`),
    ),
    includeSnippets ? undefined : partsSection(page, kit),
    includeSnippets ? undefined : slotsSection(page, kit),
    propsSection(page, props, !includeSnippets),
    includeSnippets ? undefined : componentPropsSection(page, kit),
    includeSnippets ? snippetsSection(page, snippets) : undefined,
    page.replaces.length > 0 ? `## Replaces: ${page.replaces.join(", ")}` : undefined,
    section(
      "Do not",
      page.doNot.map((text) => `- ${text}`),
    ),
    section(
      "Invariants",
      page.invariants.map((text) => `- ${text}`),
    ),
  ]);

  return `${blocks.join("\n\n")}\n`;
}

export function registryData(
  composes: Readonly<Record<string, readonly string[]>>,
  props: PropsTable,
  snippets: Snippets,
  kit: KitExports,
): RegistryData {
  const pieces: RegistryPiece[] = PIECES.map((piece) => {
    const imports = kitImportsFor(piece, kit);
    return {
      name: piece.name,
      role: piece.role ?? null,
      family: piece.family ?? null,
      job: piece.job,
      visual: piece.visual,
      docs: pieceAnchor(piece.name) ?? null,
      props: piece.props ?? null,
      svelte: {
        import: imports.svelte,
        file: isReal(piece.svelteFile) ? piece.svelteFile : null,
      },
      astro: {
        import: imports.astro,
        file: imports.astroFile,
      },
      composes: [...(composes[piece.name] ?? [])],
      replacedBy: piece.replacedBy ?? null,
      keywords: KEYWORDS[piece.name] ?? [],
    };
  });
  return {
    version: corePackage.version,
    families: FAMILIES,
    pieces,
    jobs: [...new Set(PIECES.map((piece) => piece.job))].sort(),
    antiPatterns: FAMILIES.flatMap((family) => family.doNot.map((text) => ({ family: family.family, text }))),
    pages: PAGE_LIST.map((page) => ({
      slug: page.slug,
      title: page.title,
      href: page.href,
      md: pageMarkdown(page, props, snippets, kit),
      importLine: importLineForPage(page, kit) ?? null,
    })),
  };
}

const MAINTENANCE_NOTE =
  /\b(?:candidate to merge|no component to merge|still |not yet|todo|plan to|merge onto|merge with|revisit)\b/i;

function cleanSharedJobReason(reason: string | undefined): string | undefined {
  const trimmed = reason?.trim();
  if (!trimmed || MAINTENANCE_NOTE.test(trimmed)) return undefined;
  return trimmed;
}

function piecePropLines(piece: Piece, props: PropsTable, kit: KitExports): string[] | undefined {
  const rawProps = piece.props ? props[piece.props] : kit.componentProps?.[piece.name];
  return rawProps && rawProps.length > 0 ? rawProps.map(formatPropRow) : undefined;
}

function isPrimaryOnPage(piece: Piece, kit: KitExports): boolean {
  const page = PAGE_OF.get(piece.name);
  if (!page) return false;
  if (page.slug.toLowerCase() === piece.name.toLowerCase()) return true;
  const family = familyFor(page.href);
  if (family) return family.primitive === piece.name;
  if (page.pieces[0] !== piece.name) return false;
  const imports = kitImportsFor(piece, kit);
  return imports.svelte !== null || imports.astro !== null;
}

function buildPieceDetail(piece: Piece, props: PropsTable, kit: KitExports): CliPieceDetail | undefined {
  const primary = isPrimaryOnPage(piece, kit);
  const pieceProps = piecePropLines(piece, props, kit);
  const candidates: [string, unknown][] = [
    ["props", pieceProps],
    ["propsType", pieceProps ? piece.props : undefined],
    ["parts", kit.parts?.[piece.name]],
    ["slots", kit.slots?.[piece.name]],
    ["note", primary ? undefined : cleanSharedJobReason(piece.sharedJobReason)],
    ["example", kit.examples?.[piece.name]],
  ];
  const entries = candidates.filter((pair) => pair[1] !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function cliPieceDetails(props: PropsTable, kit: KitExports): Record<string, CliPieceDetail> {
  const details: Record<string, CliPieceDetail> = {};
  for (const piece of PIECES) {
    if (piece.role === "internal" || piece.role === "deprecated") continue;
    const entry = buildPieceDetail(piece, props, kit);
    if (entry) details[piece.name] = entry;
  }
  return details;
}

export function cliRegistryData(
  composes: Readonly<Record<string, readonly string[]>>,
  props: PropsTable,
  snippets: Snippets,
  kit: KitExports,
  prebuilt?: RegistryData,
): CliRegistryData {
  const full = prebuilt ?? registryData(composes, props, snippets, kit);
  const pieceDetails = cliPieceDetails(props, kit);
  return {
    version: full.version,
    families: full.families,
    keywords: KEYWORDS,
    ...(kit.types && Object.keys(kit.types).length > 0 ? { types: kit.types } : {}),
    ...(Object.keys(pieceDetails).length > 0 ? { pieceDetails } : {}),
    pieces: full.pieces.map((piece) => ({
      name: piece.name,
      role: piece.role,
      family: piece.family,
      job: piece.job,
      visual: piece.visual,
      docs: piece.docs,
      svelte: { import: piece.svelte.import },
      astro: { import: piece.astro.import },
      composes: piece.composes,
      replacedBy: piece.replacedBy,
      keywords: piece.keywords,
    })),
    pages: PAGE_LIST.map((page) => ({
      slug: page.slug,
      title: page.title,
      href: page.href,
      md: pageMarkdown(page, props, snippets, kit, false),
    })),
  };
}

const DYNAMIC_CLI_SECTIONS = new Set(["parts", "slots", "props", "component props", "recipes", "replaces"]);

function stripRenderedPageSections(md: string): string {
  const blocks = md.trimEnd().split(/\n{2,}(?=## )/);
  const kept = blocks.filter((block) => {
    const match = /^##\s+([^:\n]+)/.exec(block);
    if (!match) return true;
    return !DYNAMIC_CLI_SECTIONS.has(match[1]?.trim().toLowerCase() ?? "");
  });
  return `${kept.join("\n\n")}\n`;
}

export function splitCliRegistry(cli: CliRegistryData): {
  index: CliRegistryIndexData;
  details: CliRegistryDetailsData;
} {
  const compactFamilies: CliRegistryCompactFamily[] = cli.families.map((family) => ({
    family: family.family,
    primitive: family.primitive,
    docs: family.docs,
    ...(Object.keys(family.drivers).length > 0
      ? {
          drivers: Object.fromEntries(
            Object.entries(family.drivers).map(([key, driver]) => [
              key,
              { ...(driver.slot !== undefined ? { slot: driver.slot } : {}), use: driver.use },
            ]),
          ),
        }
      : {}),
    ...(family.recipes.length > 0 ? { recipes: family.recipes } : {}),
    ...(family.replaces.length > 0 ? { replaces: family.replaces } : {}),
    ...(family.replacedBy && Object.keys(family.replacedBy).length > 0 ? { replacedBy: family.replacedBy } : {}),
  }));
  const pieces = cli.pieces.map((piece) => compactCliPiece(piece));
  return {
    index: {
      version: cli.version,
      families: compactFamilies,
      keywords: cli.keywords,
      pieces,
      pageSlugs: cli.pages.map((page) => page.slug),
    },
    details: {
      ...(cli.types ? { types: cli.types } : {}),
      ...(cli.pieceDetails ? { pieceDetails: cli.pieceDetails } : {}),
      pages: cli.pages.map((page) => ({ ...page, md: stripRenderedPageSections(page.md) })),
    },
  };
}

function compactImport(statement: string | null, name: string, pkg: string): string | undefined {
  if (statement === null || statement === "") return undefined;
  const prefix = `import ${name} from "${pkg}/`;
  if (statement.startsWith(prefix) && statement.endsWith('"')) return statement.slice(prefix.length, -1);
  return statement;
}

function compactCliPiece(piece: CliRegistryPiece): CliRegistryCompactPiece {
  if (piece.role === "internal" || piece.role === "deprecated") {
    return { name: piece.name, role: piece.role };
  }
  const s = compactImport(piece.svelte.import, piece.name, "@hmziqrs/brand-svelte");
  const a = compactImport(piece.astro.import, piece.name, "@hmziqrs/brand-astro");
  return {
    name: piece.name,
    ...(piece.role !== null ? { role: piece.role } : {}),
    ...(piece.family !== null ? { family: piece.family } : {}),
    ...(piece.job ? { job: piece.job } : {}),
    ...(piece.visual ? { visual: piece.visual } : {}),
    ...(piece.docs !== null ? { docs: piece.docs } : {}),
    ...(s !== undefined ? { s } : {}),
    ...(a !== undefined ? { a } : {}),
    ...(piece.composes.length > 0 ? { composes: piece.composes } : {}),
  };
}

export function llmsIndex(include: (page: DocsPage) => boolean = () => true): string {
  const familyLinks: LlmsLink[] = [];
  const pageLinks: LlmsLink[] = [];
  for (const page of PAGE_LIST) {
    if (!include(page)) continue;
    if (page.family) {
      const driverNames = Object.keys(page.family.drivers);
      const drivers = driverNames.length > 0 ? `drivers ${driverNames.join("|")}` : "";
      familyLinks.push({
        title: page.family.primitive,
        url: page.md,
        description: [page.visual, drivers].filter(Boolean).join("; "),
      });
    } else {
      pageLinks.push({ title: page.title, url: page.md, description: page.visual });
    }
  }
  const blockSections: LlmsSection[] = BLOCK_GROUPS.map((group) => ({
    title: `Blocks: ${group.title}`,
    links: group.pieces.flatMap((name) => {
      const url = pieceAnchor(name);
      return url ? [{ title: name, url, description: byName.get(name)?.visual ?? "" }] : [];
    }),
  }));
  const sections: LlmsSection[] = [
    {
      title: "Install",
      note: "Run `bun add @hmziqrs/brand-core @hmziqrs/brand-astro` (or `@hmziqrs/brand-svelte` for SvelteKit), then `bun add -D @hmziqrs/brand-check` and `bunx hmziq-brand init`.",
    },
    {
      title: "Find before you build",
      note: "Before you build UI, run `bunx hmziq-brand find <need>`, then compose the primitive and driver it names.",
    },
    { title: "Components", links: familyLinks },
    { title: "Docs", links: pageLinks },
    ...blockSections,
    {
      title: "Do NOT create",
      note: FAMILIES.flatMap((family) => family.doNot)
        .map((text) => `- ${text}`)
        .join("\n"),
    },
  ];
  return llmsText({
    name: "hmziq brand",
    tagline:
      "Svelte and Astro primitives with route, scroll-spy and static drivers, plus blocks, for hmziq sites and apps.",
    sections,
  });
}

export function llmsFull(pages: readonly string[], maxChars = 480_000): string {
  const separator = "\n\n---\n\n";
  const kept: string[] = [];
  let length = 0;
  for (const page of pages) {
    const added = kept.length === 0 ? page.length : separator.length + page.length;
    if (length + added + 1 > maxChars) break;
    kept.push(page);
    length += added;
  }
  return kept.length > 0 ? `${kept.join(separator)}\n` : "";
}

const hrefKey = (href: string): string => href.replace(/\/$/, "");
const PAGE_BY_HREF = new Map<string, DocsPage>(PAGE_LIST.map((page) => [hrefKey(page.href), page]));
const BLOCK_BY_HREF = new Map<string, BlockGroup>(
  BLOCK_GROUPS.map((group) => [hrefKey(`/blocks/${group.slug}/`), group]),
);

function anchorExists(docs: string): boolean {
  const [base = "", hash] = docs.split("#");
  const key = hrefKey(base);
  const page = PAGE_BY_HREF.get(key);
  if (page) return hash === undefined || page.sections.some((item) => item.id === hash);
  const block = BLOCK_BY_HREF.get(key);
  if (block) return hash === undefined || block.pieces.some((name) => kebab(name) === hash);
  return false;
}

function placements(): Map<string, string[]> {
  const placed = new Map<string, string[]>();
  const place = (name: string, where: string): void => {
    placed.set(name, [...(placed.get(name) ?? []), where]);
  };
  for (const group of DOCS_GROUPS)
    for (const page of group.pages) for (const name of page.pieces) place(name, page.href);
  for (const block of BLOCK_GROUPS) for (const name of block.pieces) place(name, `/blocks/${block.slug}/`);
  for (const name of TOOLS) place(name, "tools");
  return placed;
}

function placementProblems(placed: ReadonlyMap<string, readonly string[]>): string[] {
  const problems: string[] = [];
  for (const [name, where] of placed) {
    if (REMOVED.includes(name)) continue;
    if (!byName.has(name)) problems.push(`${name} is listed in ${where.join(", ")} but is not in pieces.json`);
    if (where.length > 1) problems.push(`${name} is listed twice: ${where.join(", ")}`);
  }
  for (const piece of PIECES) {
    if (REMOVED.includes(piece.name) || placed.has(piece.name)) continue;
    problems.push(`${piece.name} is in pieces.json but in no docs page, block group or internal list`);
  }
  return problems;
}

function docsAnchorProblems(): string[] {
  const pieceProblems: string[] = PIECES.flatMap((piece) =>
    piece.docs && !anchorExists(piece.docs)
      ? [`${piece.name} has docs "${piece.docs}" that points at no page or anchor`]
      : [],
  );
  const familyProblems: string[] = FAMILIES.flatMap((family) =>
    anchorExists(family.docs)
      ? []
      : [`family ${family.family} has docs "${family.docs}" that points at no page or anchor`],
  );
  return [...pieceProblems, ...familyProblems];
}

export function docsProblems(): string[] {
  return [...placementProblems(placements()), ...docsAnchorProblems()];
}
