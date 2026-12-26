import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "bun:test";
import {
  BLOCK_GROUPS,
  cliRegistryData,
  DOCS_GROUPS,
  docsPage,
  docsPages,
  docsProblems,
  llmsFull,
  type KitExports,
  llmsIndex,
  pageMarkdown,
  PIECES,
  REMOVED,
  registryData,
  SETUP,
  BRAND_GUIDE,
  TOOLS,
} from "../docs.ts";

const NO_KIT: KitExports = { subpaths: new Map(), svelteFile: () => false, astroFile: () => false };

const APPENDIX_A_PAGE_SLUGS = [
  "color",
  "typography",
  "spacing-radius-shadow",
  "materials",
  "logo",
  "icon",
  "brand-art",
  "backdrop",
  "button",
  "input",
  "field",
  "choice",
  "select",
  "date-picker",
  "slider",
  "chip",
  "search",
  "file-drop",
  "preferences",
  "rail",
  "tab-strip",
  "menu",
  "nav-bar",
  "breadcrumb",
  "pagination",
  "pager",
  "sidebar",
  "copy-row",
  "code-block",
  "terminal",
  "card",
  "window",
  "tag",
  "avatar",
  "separator",
  "dialog",
  "popover",
  "disclosure",
  "carousel",
  "list-row",
  "table",
  "chart",
  "layout",
  "notice",
  "toast",
  "progress",
  "skeleton",
  "empty-state",
  "confirm",
  "stat",
  "heading",
  "prose",
  "timeline",
  "post-meta",
  "comments",
  "notification-list",
  "chat",
  "book",
  "forms",
];

const pagesOf = (kind: string) => DOCS_GROUPS.flatMap((group) => group.pages).filter((page) => page.kind === kind);

describe("DOCS_GROUPS", () => {
  test("has 8 guides, 4 foundations and 55 component pages", () => {
    expect(pagesOf("guide")).toHaveLength(8);
    expect(pagesOf("foundation")).toHaveLength(4);
    expect(pagesOf("component")).toHaveLength(55);
    expect(docsPages()).toHaveLength(67);
  });

  test("component and foundation slugs match Appendix A of the architecture plan", () => {
    const slugs = DOCS_GROUPS.flatMap((group) => group.pages)
      .filter((page) => page.kind !== "guide")
      .map((page) => page.slug);
    expect(slugs).toEqual(APPENDIX_A_PAGE_SLUGS);
  });

  test("lists the getting started guides in order", () => {
    const guides = DOCS_GROUPS[0]?.pages.map((page) => page.href);
    expect(guides).toEqual([
      "/docs/",
      "/docs/install/",
      "/docs/setup/",
      "/docs/packages/",
      "/docs/config/",
      "/docs/social-images/",
      "/docs/upgrade/",
      "/docs/agents/",
    ]);
  });

  test("every piece name is placed once", () => {
    const placed = [
      ...DOCS_GROUPS.flatMap((group) => group.pages.flatMap((page) => [...page.pieces])),
      ...BLOCK_GROUPS.flatMap((block) => [...block.pieces]),
      ...TOOLS,
    ];
    const duplicates = placed.filter((name, index) => placed.indexOf(name) !== index);
    expect(duplicates).toEqual([]);
  });

  test("every roster piece outside REMOVED is placed", () => {
    const placed = new Set(docsProblems().filter((line) => line.includes("in no docs page")));
    expect([...placed]).toEqual([]);
    const roster = PIECES.map((piece) => piece.name).filter((name) => !REMOVED.includes(name));
    expect(roster.length).toBeGreaterThan(0);
  });

  test("setup pieces sit on their guide", () => {
    expect(docsPage("setup")?.pieces.map((piece) => piece.name)).toEqual(
      SETUP.filter((name) => PIECES.some((piece) => piece.name === name)),
    );
    expect(BRAND_GUIDE).toEqual([]);
  });
});

describe("docsPage", () => {
  test("rail has the route, scrollspy, static, numbered, marker and parts sections", () => {
    const rail = docsPage("rail");
    expect(rail?.href).toBe("/docs/components/rail/");
    expect(rail?.md).toBe("/docs/components/rail.md");
    const ids = rail?.sections.map((section) => section.id) ?? [];
    for (const id of ["route", "scrollspy", "static", "numbered", "marker", "parts"]) {
      expect(ids).toContain(id);
    }
    expect(rail?.family?.primitive).toBe("Rail");
    expect(rail?.props).toContain("RailProps");
  });

  test("returns undefined for an unknown slug", () => {
    expect(docsPage("no-such-page")).toBeUndefined();
  });
});

describe("pageMarkdown", () => {
  test("starts with the title and includes the props table", () => {
    const rail = docsPage("rail");
    expect(rail).toBeDefined();
    if (!rail) return;
    const markdown = pageMarkdown(
      rail,
      { RailProps: [{ name: "items", type: "readonly RailItemData[]", optional: true }] },
      {},
      NO_KIT,
    );
    expect(markdown.startsWith("# Rail")).toBe(true);
    expect(markdown).toContain("## Props");
    expect(markdown).toContain("| items | `readonly RailItemData[]` | yes |");
    expect(markdown).toContain("## Do not");
  });

  test("embeds demo snippets for the page verbatim", () => {
    const rail = docsPage("rail");
    if (!rail) throw new Error("rail page missing");
    const markdown = pageMarkdown(rail, {}, { "rail/route": { svelte: "<Rail />", astro: "<Rail />" } }, NO_KIT);
    expect(markdown).toContain("### route\n\n```svelte\n<Rail />\n```\n\n```astro\n<Rail />\n```");
  });
});

describe("registry", () => {
  const kit: KitExports = {
    subpaths: new Map([["ui/select", new Set(["Select"])]]),
    svelteFile: (path) => path === "components/rail.svelte",
    astroFile: () => false,
  };
  const registry = registryData({}, {}, {}, kit);
  const piece = (name: string) => registry.pieces.find((item) => item.name === name);

  test("emits a svelte import only for existing component/block files or ui subpath exports", () => {
    expect(piece("Rail")?.svelte.import).toBe('import Rail from "@hmziqrs/brand-svelte/components/rail.svelte"');
    expect(piece("Select")?.svelte.import).toBe('import { Select } from "@hmziqrs/brand-svelte/ui/select"');
    expect(piece("Dialog")?.svelte.import).toBeNull();
  });

  test("every astro file it names exists in brand-astro", () => {
    const astroRoot = fileURLToPath(new URL("../../brand-astro/src/", import.meta.url));
    const missing = registry.pieces.flatMap((item) =>
      item.astro.file !== null && !existsSync(join(astroRoot, item.astro.file))
        ? [`${item.name}: ${item.astro.file}`]
        : [],
    );
    expect(missing).toEqual([]);
  });

  test("page entries carry the page href, not the markdown href", () => {
    const rail = registry.pages.find((page) => page.slug === "rail");
    expect(rail?.href).toBe("/docs/components/rail/");
  });
});

describe("llms", () => {
  test("llmsFull keeps whole pages within maxChars", () => {
    expect(llmsFull(["aaaa", "bbbb"], 10)).toBe("aaaa\n");
    expect(llmsFull(["aaaa", "bbbb"], 4)).toBe("");
    const all = llmsFull(["aaaa", "bbbb"], 100);
    expect(all).toContain("aaaa");
    expect(all).toContain("bbbb");
  });

  test("llmsFull with the default budget stays under 480000 characters", () => {
    const pages = docsPages().map((page) => pageMarkdown(page, {}, {}, NO_KIT));
    expect(llmsFull(pages).length).toBeLessThanOrEqual(480_000);
  });

  test("llmsIndex lists the rail family with its drivers and the find command", () => {
    const index = llmsIndex();
    expect(index.startsWith("# hmziq brand")).toBe(true);
    expect(index).toContain("bunx hmziq-brand find <need>");
    expect(index).toContain("- [Rail](/docs/components/rail.md)");
    expect(index).toContain("drivers route|scrollspy|static");
    expect(index).toContain("## Do NOT create");
  });
});

describe("cliRegistryData", () => {
  const kit: KitExports = {
    subpaths: new Map([
      ["ui/card", new Set(["Card"])],
      ["ui/button", new Set(["Button"])],
      ["ui/dropdown-menu", new Set(["DropdownMenu"])],
      ["ui/context-menu", new Set(["ContextMenu"])],
    ]),
    svelteFile: (path) => path === "components/rail.svelte" || path === "components/nav-bar.svelte",
    astroFile: (path) => path === "components/nav-bar.astro" || path === "starwind/card/Card.astro",
    parts: {
      Card: {
        svelte: ["Card", "CardHeader", "CardTitle", "CardContent"],
        astro: ["Card", "CardHeader", "CardTitle", "CardContent"],
      },
      DropdownMenu: {
        svelte: ["DropdownMenu", "DropdownMenuTrigger", "DropdownMenuContent"],
      },
      ContextMenu: {
        svelte: ["ContextMenu", "ContextMenuTrigger", "ContextMenuContent"],
      },
    },
    slots: {
      NavBar: { svelte: ["start", "end"], astro: ["start", "end"] },
      Banner: { svelte: ["actions", "heading"], astro: ["actions", "title"] },
      Rail: { svelte: ["after", "item"], astro: ["after", "item"] },
    },
    componentProps: {
      Card: [
        { name: "class", type: "string", optional: true },
        { name: "size", type: '"default" | "sm"', optional: true },
      ],
      OutlineCard: [{ name: "href", type: "string", optional: true }],
    },
  };

  const props = {
    RailProps: [
      { name: "items", type: "readonly RailItemData[]", optional: true },
      { name: "driver", type: "RailDriver", optional: false },
    ],
    OutlineCardProps: [{ name: "href", type: "string", optional: true }],
    NavBarProps: [
      { name: "variant", type: '"bar" | "centered" | "floating"', optional: true },
      { name: "sticky", type: "boolean", optional: true },
    ],
  };

  const snippets = {
    "rail/route": { svelte: "<Rail />", astro: "<Rail />" },
    "card/index": {
      svelte:
        "<Card>\n  <CardHeader>\n    <CardTitle>Title</CardTitle>\n  </CardHeader>\n  <CardContent>Body</CardContent>\n</Card>",
      astro:
        "<Card>\n  <CardHeader>\n    <CardTitle>Title</CardTitle>\n  </CardHeader>\n  <CardContent>Body</CardContent>\n</Card>",
    },
    "nav-bar/index": { svelte: "<NavBar />", astro: "<NavBar />" },
  };

  const cli = cliRegistryData({}, props, snippets, kit);
  const full = registryData({}, props, snippets, kit);

  test("formats props compactly as single lines and omits snippet fences", () => {
    const rail = cli.pages.find((page) => page.slug === "rail");
    expect(rail?.md).toContain("## Props\n\n- RailProps: items?: readonly RailItemData[], driver: RailDriver");
    expect(rail?.md).not.toContain("| Prop | Type | Optional |");
    expect(rail?.md).not.toContain("## Snippets");
  });

  test("includes Parts, Slots, and Component props for uncovered pieces", () => {
    const card = cli.pages.find((page) => page.slug === "card");
    expect(card?.md).toContain(
      "## Parts\n\n- svelte: Card, CardHeader, CardTitle, CardContent\n- astro: Card, CardHeader, CardTitle, CardContent",
    );
    expect(card?.md).toContain('## Component props\n\n- Card: class?: string, size?: "default" | "sm"');
    expect(card?.md).not.toContain("- OutlineCard: href?: string");

    const menu = cli.pages.find((page) => page.slug === "menu");
    expect(menu?.md).toContain("- DropdownMenu (svelte): DropdownMenu, DropdownMenuTrigger, DropdownMenuContent");
    expect(menu?.md).toContain("- ContextMenu (svelte): ContextMenu, ContextMenuTrigger, ContextMenuContent");

    const navBar = cli.pages.find((page) => page.slug === "nav-bar");
    expect(navBar?.md).toContain("## Slots\n\n- NavBar: start, end");

    const notice = cli.pages.find((page) => page.slug === "notice");
    expect(notice?.md).toContain("## Slots\n\n- Banner: actions (svelte: heading; astro: title)");
  });

  test("keeps full registry pageMarkdown unchanged and strictly larger than cliRegistryData", () => {
    for (const slug of ["rail", "card", "nav-bar"]) {
      const cliPage = cli.pages.find((page) => page.slug === slug);
      const fullPage = full.pages.find((page) => page.slug === slug);
      if (!cliPage || !fullPage) throw new Error(`missing page ${slug}`);
      expect(fullPage.md).not.toContain("## Parts");
      expect(fullPage.md).not.toContain("## Slots");
      expect(fullPage.md).not.toContain("## Component props");
      expect(cliPage.md.length).toBeLessThan(fullPage.md.length);
    }
  });
});
