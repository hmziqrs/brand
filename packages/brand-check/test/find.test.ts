import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { findMatches } from "../src/cli/find.ts";
import { avoidNote, registryIndex } from "../src/cli/registry.ts";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const bin = join(packageRoot, "bin/brand.ts");

let scratchRoot = "";

beforeAll(() => {
  scratchRoot = mkdtempSync(join(tmpdir(), "brand-find-"));
});

afterAll(() => {
  rmSync(scratchRoot, { recursive: true, force: true });
});

let dirCounter = 0;
function makeProjectDir(files: Record<string, string>): string {
  dirCounter++;
  const dir = join(scratchRoot, `proj-${dirCounter}`);
  Bun.spawnSync(["mkdir", "-p", dir]);
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), content);
  }
  return dir;
}

function run(args: string[], cwd = packageRoot) {
  const started = performance.now();
  const result = Bun.spawnSync([process.execPath, bin, ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    status: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
    ms: performance.now() - started,
  };
}

describe("find", () => {
  test("toc puts the scroll-spy Rail driver first and names what it replaces", () => {
    const result = run(["find", "toc"]);
    expect(result.status).toBe(0);
    const [first] = result.stdout.split("\n");
    expect(first?.startsWith("1. Rail driver=scrollspy")).toBe(true);
    expect(first).toContain("(replaces Toc)");
  });

  test("on this page puts the same driver first", () => {
    const result = run(["find", "on this page"]);
    expect(result.status).toBe(0);
    expect(result.stdout.startsWith("1. Rail driver=scrollspy")).toBe(true);
  });

  test("prints the recipe, both imports and the docs URL for a match", () => {
    const result = run(["find", "on this page"]);
    expect(result.stdout).toContain("   recipe: PostContents variant=rail (Rail driver=scrollspy, data-slot=toc)");
    expect(result.stdout).toContain('   svelte: import Rail from "@hmziqrs/brand-svelte/components/rail.svelte"');
    expect(result.stdout).toContain("   astro:  import Rail from");
    expect(result.stdout).toContain("   docs:   https://brand.hmziq.rs/docs/components/rail/");
  });

  test("a need with no match prints one line and exits 1", () => {
    const result = run(["find", "zzqxv nothing here"]);
    expect(result.status).toBe(1);
    expect(result.stdout.trim().split("\n")).toHaveLength(1);
    expect(result.stdout).toContain("No match for");
  });

  test("without a need it exits 2", () => {
    expect(run(["find"]).status).toBe(2);
  });

  test("a need made only of stop words matches nothing", () => {
    const result = run(["find", "the"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("No match for");
  });

  test("docs nav puts the Rail family first, since it replaces DocsNav", () => {
    const result = run(["find", "docs nav"]);
    expect(result.status).toBe(0);
    expect(result.stdout.startsWith("1. Rail driver=route (replaces DocsNav)")).toBe(true);
    expect(result.stdout).toContain("   recipe: DocsSidebar");
  });

  test("an unknown option is a usage error, not a crash", () => {
    const result = run(["find", "toc", "--bogus"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Unknown option '--bogus'");
    expect(result.stderr).toContain("Usage: hmziq-brand find <need>");
  });

  test("--json returns the matches as an array", () => {
    const result = run(["find", "toc", "--json"]);
    expect(result.status).toBe(0);
    const matches = JSON.parse(result.stdout) as { title: string; replaces: string[] }[];
    expect(Array.isArray(matches)).toBe(true);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0]?.title).toBe("Rail driver=scrollspy");
    expect(matches[0]?.replaces).toContain("Toc");
  });

  test("answers well under a second", () => {
    expect(run(["find", "on this page"]).ms).toBeLessThan(1000);
  });

  test("natural-language queries resolve to the expected component without deprecated or forbidden hits", () => {
    const cases: [string, string][] = [
      ["table of contents", "Rail driver=scrollspy"],
      ["comparison", "DataTable"],
      ["comparison table", "DataTable"],
      ["nothing to show", "EmptyState"],
      ["keyboard shortcut", "Kbd"],
      ["hotkey", "Kbd"],
      ["navbar", "NavBar"],
      ["pill", "Tag"],
      ["404", "NotFoundPage"],
      ["badge", "Tag"],
      ["copy button", "CopyButton"],
      ["banner", "Banner"],
      ["modal", "Dialog"],
      ["loading", "Skeleton"],
      ["stats", "StatCard"],
      ["signup", "SignUpForm"],
      ["checkbox", "Checkbox"],
      ["select", "Select"],
      ["table", "DataTable"],
      ["right click", "ContextMenu"],
      ["login", "SignInForm"],
      ["autocomplete", "Combobox"],
    ];
    for (const [query, expected] of cases) {
      const result = run(["find", query, "--json"]);
      expect(result.status).toBe(0);
      const matches = JSON.parse(result.stdout) as { title: string }[];
      const titles = matches.map((m) => m.title);
      expect(titles).toContain(expected);
      expect(titles).not.toContain("Badge");
      expect(titles).not.toContain("ButtonLink");
      expect(titles).not.toContain("Empty");
    }
  });

  test("--compact prints one line per match and --list prints inventory rows", () => {
    const compact = run(["find", "keyboard shortcut", "--compact"]);
    expect(compact.status).toBe(0);
    expect(compact.stdout.trim().split("\n")).toHaveLength(1);
    expect(compact.stdout).toContain("1. Kbd |");

    const list = run(["find", "table", "--list"]);
    expect(list.status).toBe(0);
    expect(list.stdout).toContain("DataTable");
  });

  test("--framework astro omits svelte imports and excludes svelte-only components", () => {
    const result = run(["find", "on this page", "--framework", "astro"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("   astro:  import Rail from");
    expect(result.stdout).not.toContain("   svelte:");

    const compact = run(["find", "on this page", "--compact", "--framework", "astro"]);
    expect(compact.status).toBe(0);
    expect(compact.stdout).toContain("astro: @hmziqrs/brand-astro/components/rail.astro");
    expect(compact.stdout).not.toContain("svelte:");

    const list = run(["find", "on this page", "--list", "--framework", "astro"]);
    expect(list.status).toBe(0);
    expect(list.stdout).toContain("@hmziqrs/brand-astro/");
    expect(list.stdout).not.toContain("@hmziqrs/brand-svelte/");

    const modal = run(["find", "modal", "--framework", "astro", "--json"]);
    if (modal.status === 0) {
      const matches = JSON.parse(modal.stdout) as { title: string; svelte: string | null; astro: string | null }[];
      expect(matches.every((m) => m.svelte === null && m.astro !== null)).toBe(true);
      expect(matches.map((m) => m.title)).not.toContain("Dialog");
    } else {
      expect(modal.status).toBe(1);
    }

    const selectAstro = run(["find", "select", "--framework", "astro", "--json"]);
    expect(selectAstro.status).toBe(0);
    const astroSelectMatches = JSON.parse(selectAstro.stdout) as {
      title: string;
      svelte: string | null;
      astro: string | null;
    }[];
    expect(astroSelectMatches.map((m) => m.title)).not.toContain("Select");
    expect(astroSelectMatches.every((m) => m.svelte === null && m.astro !== null)).toBe(true);

    const toasterAstro = run(["find", "toaster", "--framework", "astro"]);
    expect(toasterAstro.status).toBe(1);
    expect(toasterAstro.stdout).toContain("No match for");

    const toasterSvelte = run(["find", "toaster", "--framework", "svelte", "--json"]);
    expect(toasterSvelte.status).toBe(0);
    const svelteToasterMatches = JSON.parse(toasterSvelte.stdout) as { title: string }[];
    expect(svelteToasterMatches.map((m) => m.title)).toContain("Toaster");
  });

  test("--framework svelte omits astro imports and returns svelte imports", () => {
    const result = run(["find", "on this page", "--framework", "svelte"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('   svelte: import Rail from "@hmziqrs/brand-svelte/components/rail.svelte"');
    expect(result.stdout).not.toContain("   astro:");

    const json = run(["find", "on this page", "--framework", "svelte", "--json"]);
    expect(json.status).toBe(0);
    const matches = JSON.parse(json.stdout) as { svelte: string | null; astro: string | null }[];
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((m) => m.svelte !== null && m.astro === null)).toBe(true);
  });

  test("invalid --framework exits 2 with usage", () => {
    const result = run(["find", "toc", "--framework", "react"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Invalid --framework "react"');
    expect(result.stderr).toContain("Usage: hmziq-brand find <need>");
  });

  test("auto-detects framework from AGENTS.md, config files, and package.json in cwd", () => {
    const astroConfigDir = makeProjectDir({ "astro.config.ts": "export default {};\n" });
    const astroFromConfig = run(["find", "on this page"], astroConfigDir);
    expect(astroFromConfig.status).toBe(0);
    expect(astroFromConfig.stdout).toContain("   astro:  import Rail from");
    expect(astroFromConfig.stdout).not.toContain("   svelte:");

    const svelteConfigDir = makeProjectDir({ "svelte.config.js": "export default {};\n" });
    const svelteFromConfig = run(["find", "on this page"], svelteConfigDir);
    expect(svelteFromConfig.status).toBe(0);
    expect(svelteFromConfig.stdout).toContain("   svelte: import Rail from");
    expect(svelteFromConfig.stdout).not.toContain("   astro:");

    const sveltePkgDir = makeProjectDir({
      "package.json": JSON.stringify({ dependencies: { "@hmziqrs/brand-svelte": "^0.1.0" } }),
    });
    const svelteFromPkg = run(["find", "on this page"], sveltePkgDir);
    expect(svelteFromPkg.status).toBe(0);
    expect(svelteFromPkg.stdout).toContain("   svelte: import Rail from");
    expect(svelteFromPkg.stdout).not.toContain("   astro:");

    const agentsWinsDir = makeProjectDir({
      "AGENTS.md": "# AGENTS.md\n\n- Framework: astro — explicit\n",
      "svelte.config.js": "export default {};\n",
    });
    const fromAgents = run(["find", "on this page"], agentsWinsDir);
    expect(fromAgents.status).toBe(0);
    expect(fromAgents.stdout).toContain("   astro:  import Rail from");
    expect(fromAgents.stdout).not.toContain("   svelte:");

    const bothDir = makeProjectDir({
      "astro.config.mjs": "export default {};\n",
      "svelte.config.ts": "export default {};\n",
    });
    const fromBoth = run(["find", "on this page"], bothDir);
    expect(fromBoth.status).toBe(0);
    expect(fromBoth.stdout).toContain("   svelte: import Rail from");
    expect(fromBoth.stdout).toContain("   astro:  import Rail from");
  });

  test("excludes pattern showcases lacking svelte and astro implementations", () => {
    for (const query of ["PresetWall", "RingPresets", "TableRecipe", "corner rings", "band arcs", "material wash"]) {
      const result = run(["find", query, "--json"]);
      if (result.status !== 0) continue;
      const matches = JSON.parse(result.stdout) as { title: string; svelte: string | null; astro: string | null }[];
      for (const match of matches) {
        expect(match.svelte !== null || match.astro !== null).toBe(true);
        expect(["PresetWall", "RingPresets", "TableRecipe"]).not.toContain(match.title);
      }
    }
  });
});

describe("the owner's choices", () => {
  const rows: readonly [query: string, pieces: readonly string[], rule: string][] = [
    ["blog list", ["PostList", "PostList"], "Posts are pictures or cards, never vertical rows."],
    ["changelog", ["ReleaseTimelinePage"], "one timeline page"],
    ["faq", ["FaqPage", "FaqSection"], "landing page gets FaqSection"],
    ["card", ["Card", "OutlineCard", "PersonCard", "PostCard"], "PersonCard is only for people"],
    ["hero", ["HeroShell"], "product in a window"],
    ["product hero with window", ["HeroShell"], "product in a window"],
    ["closing call to action", ["Section"], "one flat orange band"],
    ["section heading", ["SectionHead", "SectionHead"], "above its content, never beside it"],
    ["material", ["SurfaceTile", "ShaderMaterial"], "behind a real object"],
    ["glass", ["Glass"], "never on the plain page"],
    ["frosted", ["Glass"], "never on the plain page"],
    ["panel over material", ["Glass"], "never on the plain page"],
    ["caption over picture", ["Glass"], "never on the plain page"],
  ];

  for (const framework of ["astro", "svelte"]) {
    test.each(rows)(`"%s" has one answer in ${framework}`, (query, pieces, rule) => {
      const json = run(["find", query, "--json", "--framework", framework]);
      expect(json.status).toBe(0);
      const matches = JSON.parse(json.stdout) as { name: string; rule: string }[];
      expect(matches.map((match) => match.name)).toEqual([...pieces]);
      for (const match of matches) expect(match.rule).toContain(rule);
      const text = run(["find", query, "--framework", framework]).stdout;
      expect(text.split("\n")[0]).toContain("USE for ");
      expect(text).toContain(`Rule: `);
    });
  }

  test.each(["og image", "og", "social image", "social card", "link preview image", "open graph"])(
    '"%s" finds the social image template first',
    (query) => {
      for (const framework of ["astro", "svelte", "all"]) {
        const [first] = findMatches(query, undefined, framework as "astro" | "svelte" | "all");
        expect(first?.name).toBe("renderOgPng");
      }
      const { stdout, status } = run(["find", query, "--compact"]);
      expect(status).toBe(0);
      expect(stdout.split("\n")[0]).toStartWith("1. renderOgPng  USE for every social image");
      expect(stdout).toContain("Never build one by hand");
    },
  );

  test.each(["facebook cover", "x header", "twitter banner", "cover photo"])(
    '"%s" finds the profile cover template first',
    (query) => {
      expect(findMatches(query, undefined, "all")[0]?.name).toBe("renderCoverPng");
      expect(run(["show", "renderCoverPng"]).stdout).toContain("## Profile covers");
    },
  );

  test("show explains how to draw a social image", () => {
    for (const name of ["renderOgPng", "social-images"]) {
      const { stdout, status } = run(["show", name]);
      expect(status).toBe(0);
      expect(stdout).toContain("**The one to use:** renderOgPng");
      expect(stdout).toContain("## Logo and background");
    }
  });

  test("names Glass for glass", () => {
    expect(run(["find", "glass"]).stdout).toContain("1. Glass  USE for");
  });

  test("a longer need that contains a known one gets the same answer", () => {
    expect(run(["find", "a blog list with pictures"]).stdout).toContain("Posts are pictures or cards");
  });

  test("a need that only shares one word with a choice is ranked as before", () => {
    const result = run(["find", "table card"]);
    expect(result.stdout).not.toContain("Rule: ");
  });

  test("--limit still limits the answer", () => {
    const result = run(["find", "card", "--limit", "2", "--json"]);
    expect((JSON.parse(result.stdout) as unknown[]).length).toBe(2);
  });

  test("a piece the owner did not choose is never an alternative", () => {
    for (const query of ["shader tile", "gallery of materials", "magazine", "release notes"]) {
      const { stdout } = run(["find", query, "--json"]);
      expect(stdout).not.toMatch(/"name":"(?:MagazineIndex|ReleaseNotes|CatalogCard)"/);
    }
  });

  test("a need that names a piece not to use gets the warning from show and the piece to use", () => {
    const { choices } = registryIndex();
    for (const { avoid, use } of choices) {
      for (const name of avoid) {
        const matches = findMatches(name);
        expect(matches.map((match) => match.name)).toEqual(use.map((entry) => entry.piece ?? entry.as));
        expect(matches[0]?.warning).toBe(`${name}: ${avoidNote(name)}`);
      }
    }
    const [warning, answer] = run(["find", "ProductHero", "--compact"]).stdout.split("\n");
    expect(warning).toStartWith("ProductHero: **Not the one to use.** Use HeroShell instead.");
    expect(answer).toStartWith("1. HeroShell  USE for");
    expect(run(["show", "ProductHero"]).stdout).toContain("**Not the one to use.** Use HeroShell instead.");
  });

  test("a closing call to action names the orange band", () => {
    expect(run(["find", "closing cta"]).stdout).toContain('1. <Section band="orange">  USE for');
  });

  test("show marks the chosen piece and points away from the others", () => {
    expect(run(["show", "PostList"]).stdout).toContain('**The one to use:** PostList variant="pictures"');
    expect(run(["show", "ReleaseNotes"]).stdout).toContain("**Not the one to use.** Use ReleaseTimelinePage instead.");
    expect(run(["show", "Rail"]).stdout).not.toContain("the one to use");
  });
});

describe("show", () => {
  test("prints the Rail docs page as markdown", () => {
    const result = run(["show", "Rail"]);
    expect(result.status).toBe(0);
    expect(result.stdout.startsWith("# Rail")).toBe(true);
  });

  test("matches names without regard to case", () => {
    const result = run(["show", "rail"]);
    expect(result.status).toBe(0);
    expect(result.stdout.startsWith("# Rail")).toBe(true);
  });

  test("an unknown name exits 1 and suggests the closest names", () => {
    const result = run(["show", "Railx"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Unknown component Railx.");
    expect(result.stderr).toContain("Closest: Rail");
  });

  test("an unknown option is a usage error, not a crash", () => {
    const result = run(["show", "Rail", "--bogus"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Unknown option '--bogus'");
    expect(result.stderr).toContain("Usage: hmziq-brand show");
  });

  test("--json returns the name, docs URL and markdown", () => {
    const result = run(["show", "Rail", "--json"]);
    expect(result.status).toBe(0);
    const page = JSON.parse(result.stdout) as { name: string; url: string; markdown: string };
    expect(page.name).toBe("Rail");
    expect(page.url).toBe("https://brand.hmziq.rs/docs/components/rail/");
    expect(page.markdown.startsWith("# Rail")).toBe(true);
  });

  test("--framework filters the Import line in markdown and --json output", () => {
    const astro = run(["show", "Rail", "--framework", "astro"]);
    expect(astro.status).toBe(0);
    const astroImport = astro.stdout.split("\n").find((line) => line.startsWith("Import:"));
    expect(astroImport).toBe('Import: astro `import Rail from "@hmziqrs/brand-astro/components/rail.astro"`');

    const svelte = run(["show", "Rail", "--framework", "svelte"]);
    expect(svelte.status).toBe(0);
    const svelteImport = svelte.stdout.split("\n").find((line) => line.startsWith("Import:"));
    expect(svelteImport).toBe('Import: svelte `import Rail from "@hmziqrs/brand-svelte/components/rail.svelte"`');
    expect(svelte.stdout).toContain("- RailItem: after, row");
    expect(svelte.stdout).not.toContain("(svelte: row)");

    const astroJson = run(["show", "Rail", "--framework", "astro", "--json"]);
    expect(astroJson.status).toBe(0);
    const parsed = JSON.parse(astroJson.stdout) as { markdown: string };
    expect(parsed.markdown).toContain('Import: astro `import Rail from "@hmziqrs/brand-astro/components/rail.astro"`');
    expect(parsed.markdown).not.toContain("@hmziqrs/brand-svelte");
  });

  test("auto-detects framework in cwd and rejects invalid --framework", () => {
    const astroDir = makeProjectDir({ "astro.config.mjs": "export default {};\n" });
    const detected = run(["show", "Rail"], astroDir);
    expect(detected.status).toBe(0);
    expect(detected.stdout).toContain('Import: astro `import Rail from "@hmziqrs/brand-astro/components/rail.astro"`');
    expect(detected.stdout).not.toContain("@hmziqrs/brand-svelte");

    const bogus = run(["show", "Rail", "--framework", "solid"]);
    expect(bogus.status).toBe(2);
    expect(bogus.stderr).toContain('Invalid --framework "solid"');
    expect(bogus.stderr).toContain("Usage: hmziq-brand show");

    const inputSvelte = run(["show", "Input", "--full", "--framework", "svelte"]);
    expect(inputSvelte.status).toBe(0);
    expect(inputSvelte.stdout).toContain("- InputGroup:");
    expect(inputSvelte.stdout).not.toContain("(svelte):");
    expect(inputSvelte.stdout).not.toContain("(astro):");
  });

  test("resolves blocks, secondary shared-page pieces, page slugs, batching, and view flags", () => {
    const footer = run(["show", "SiteFooter", "--compact", "--framework", "svelte"]);
    expect(footer.status).toBe(0);
    expect(footer.stdout).toContain("# SiteFooter");
    expect(footer.stdout).toContain("@hmziqrs/brand-svelte/components/site-footer.svelte");
    expect(footer.stdout).toContain("## Props");
    expect(footer.stdout).not.toContain("Docs: https://");

    const sortable = run(["show", "SortableHead", "--compact", "--framework", "svelte"]);
    expect(sortable.status).toBe(0);
    expect(sortable.stdout).toContain("# SortableHead");
    expect(sortable.stdout).toContain("sortable-head.svelte");
    expect(sortable.stdout).not.toContain("import { Table }");

    const fullSortable = run(["show", "SortableHead", "--full", "--framework", "svelte"]);
    expect(fullSortable.status).toBe(0);
    expect(fullSortable.stdout.startsWith("# Table")).toBe(true);

    const slug = run(["show", "layout", "--props", "--framework", "svelte"]);
    expect(slug.status).toBe(0);
    expect(slug.stdout).toContain("# Layout");
    expect(slug.stdout).toContain("## Props");
    expect(slug.stdout).not.toContain("## Recipes");

    const tabSection = run(["show", "TabStrip", "--section", "types", "--framework", "svelte"]);
    expect(tabSection.status).toBe(0);
    expect(tabSection.stdout).toContain("TabStripItem:");
    expect(tabSection.stdout).not.toContain("## Drivers");

    const batch = run(["show", "Rail", "DocsSidebar", "--compact", "--framework", "svelte"]);
    expect(batch.status).toBe(0);
    expect(batch.stdout).toContain("# Rail");
    expect(batch.stdout).toContain("# DocsSidebar");

    const batchFull = run(["show", "Rail", "TabStrip", "--full", "--compact", "--framework", "svelte", "--json"]);
    expect(batchFull.status).toBe(0);
    const items = JSON.parse(batchFull.stdout) as { name: string }[];
    expect(items).toHaveLength(2);

    const inputOtp = run(["show", "InputOtp", "--framework", "svelte"]);
    expect(inputOtp.status).toBe(0);
    expect(inputOtp.stdout).toContain('import { InputOTP } from "@hmziqrs/brand-svelte/ui/input-otp"');
  });

  test("groups sibling drivers in --compact, supports --limit and --with-props, and fixes key queries", () => {
    const tabs = run(["find", "tabs", "--compact", "--framework", "svelte"]);
    expect(tabs.status).toBe(0);
    expect(tabs.stdout.trim().split("\n")).toHaveLength(1);
    expect(tabs.stdout).toContain("TabStrip [panel, route, pressed]");

    const limited = run(["find", "card", "--limit", "1", "--with-props", "--compact", "--framework", "svelte"]);
    expect(limited.status).toBe(0);
    expect(limited.stdout.trim().split("\n")).toHaveLength(2);
    expect(limited.stdout).toContain("props:");
    expect(limited.stdout).toContain("\nRule: ");

    const miss = run(["find", "raillz"]);
    expect(miss.status).toBe(1);
    expect(miss.stdout.trim().split("\n")).toHaveLength(1);
    expect(miss.stdout).toContain("Closest:");

    for (const [query, expected] of [
      ["radio buttons", "RadioGroup"],
      ["verification code", "InputOtp"],
      ["filter bar", "CollectionToolbar"],
      ["social login", "ProviderButtons"],
      ["sortable table", "SortableHead"],
      ["settings form", "SettingsSection"],
      ["resizable", "ResizablePanelGroup"],
      ["markdown", "Prose"],
    ] as const) {
      const result = run(["find", query, "--json", "--framework", "svelte"]);
      expect(result.status).toBe(0);
      const matches = JSON.parse(result.stdout) as { name: string }[];
      expect(matches[0]?.name).toBe(expected);
    }
  });

  test("scopes shared-page props, slots, and types without empty headings and keeps Parts in --props", () => {
    const card = run(["show", "Card", "--props", "--framework", "svelte"]);
    expect(card.status).toBe(0);
    expect(card.stdout).toContain("## Parts");
    expect(card.stdout).toContain("CardHeader");
    expect(card.stdout).toContain("## Component props");
    expect(card.stdout).toContain("- Card:");
    expect(card.stdout).not.toContain("## Slots");
    expect(card.stdout).not.toContain("## Props");
    expect(card.stdout).not.toContain("OutlineCard");
    expect(card.stdout).not.toContain("SurfaceTile");
    expect(card.stdout).not.toContain("CatalogItem");

    const emptyState = run(["show", "EmptyState", "--props", "--framework", "svelte"]);
    expect(emptyState.status).toBe(0);
    expect(emptyState.stdout).toContain("- EmptyStateProps:");
    expect(emptyState.stdout).not.toContain("## Component props");
    expect(emptyState.stdout).not.toContain("NoResults");
    expect(emptyState.stdout).not.toContain("ErrorState");
    expect(emptyState.stdout).not.toContain("DataState");
    expect(emptyState.stdout).not.toContain("- Empty:");

    const chart = run(["show", "Chart", "--props", "--framework", "svelte"]);
    expect(chart.status).toBe(0);
    expect(chart.stdout).not.toContain("## Props");
    expect(chart.stdout).not.toContain("TrendChart");
    expect(chart.stdout).not.toContain("TrendChartPoint");

    const listRow = run(["show", "ListRow", "--props", "--framework", "svelte"]);
    expect(listRow.status).toBe(0);
    expect(listRow.stdout).toContain("- ListRowProps:");
    expect(listRow.stdout).not.toContain("## Component props");
    expect(listRow.stdout).not.toContain("- Item:");
    expect(listRow.stdout).not.toContain("RowActionItem");
    expect(listRow.stdout).not.toContain("- Icon:");
    expect(listRow.stdout).not.toContain("## Types");

    const readingShell = run(["show", "ReadingShell", "--props", "--framework", "svelte"]);
    expect(readingShell.status).toBe(0);
    expect(readingShell.stdout).toContain("- ReadingShellProps:");
    expect(readingShell.stdout).not.toContain("## Component props");
    expect(readingShell.stdout).not.toContain("- AppPage:");
    expect(readingShell.stdout).not.toContain("- StatGrid:");
    expect(readingShell.stdout).not.toContain("- ScrollArea:");
    expect(readingShell.stdout).not.toContain("- ResizablePanelGroup:");

    const rail = run(["show", "Rail", "--props", "--framework", "svelte"]);
    expect(rail.status).toBe(0);
    expect(rail.stdout).toContain("- RailProps:");
    expect(rail.stdout).toContain("- RailGroupProps:");
    expect(rail.stdout).toContain("- RailItemProps:");

    const copyRow = run(["show", "CopyRow", "--props", "--framework", "svelte"]);
    expect(copyRow.status).toBe(0);
    expect(copyRow.stdout).toContain("- CopyRowProps:");
    expect(copyRow.stdout).toContain("- CopyButtonProps:");
    expect(copyRow.stdout).toContain("- CommandProps:");

    const bubble = run(["show", "Bubble", "--props", "--framework", "svelte"]);
    expect(bubble.status).toBe(0);
    expect(bubble.stdout).toContain("- Bubble: Bubble,");
    expect(bubble.stdout).not.toContain("(svelte):");
    expect(bubble.stdout).not.toContain("- Message:");
    expect(bubble.stdout).not.toContain("- Questionnaire:");

    const dialog = run(["show", "Dialog", "--props", "--framework", "svelte"]);
    expect(dialog.status).toBe(0);
    expect(dialog.stdout).toContain("- Dialog: Dialog,");
    expect(dialog.stdout).not.toContain("(svelte):");
    expect(dialog.stdout).not.toContain("- AlertDialog:");
    expect(dialog.stdout).not.toContain("- Sheet:");
    expect(dialog.stdout).not.toContain("- Drawer:");
  });

  test("reports Svelte only and omits Svelte props for svelte-only pieces viewed with --framework astro", () => {
    const result = run(["show", "ResizablePanelGroup", "--props", "--framework", "astro"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Import: Svelte only");
    expect(result.stdout).not.toContain("## Props");
    expect(result.stdout).not.toContain("direction:");
    expect(result.stdout).not.toContain("onLayoutChange");

    const dialogAstro = run(["show", "Dialog", "--props", "--framework", "astro"]);
    expect(dialogAstro.status).toBe(0);
    expect(dialogAstro.stdout).toContain("Import: Svelte only");
    expect(dialogAstro.stdout).not.toContain("## Props");
    expect(dialogAstro.stdout).not.toContain("## Parts");
  });

  test("closestNames excludes internal pieces from show and find suggestions", () => {
    const showMiss = run(["show", "SiteLayou"]);
    expect(showMiss.status).toBe(1);
    expect(showMiss.stderr).toContain("Closest:");
    expect(showMiss.stderr).not.toContain("SiteLayout");

    const findMiss = run(["find", "CarbonTweake"]);
    expect(findMiss.status).toBe(1);
    expect(findMiss.stdout).toContain("Closest:");
    expect(findMiss.stdout).not.toContain("CarbonTweaker");
    expect(findMiss.stdout).not.toContain("LogoTweaker");
  });
});

describe("families", () => {
  test("lists families compactly by default and keeps --compact as a no-op", () => {
    const result = run(["families"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("rail  Rail [route|scrollspy|static]  /docs/components/rail/");
    expect(result.stdout).not.toContain("https://brand.hmziq.rs");
    expect(result.stdout).not.toContain("drivers: none");

    const compact = run(["families", "--compact"]);
    expect(compact.status).toBe(0);
    expect(compact.stdout).toBe(result.stdout);
  });

  test("a positional argument is a usage error, not a crash", () => {
    const result = run(["families", "foo"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("does not take positional arguments");
    expect(result.stderr).toContain("Usage: hmziq-brand families");
  });

  test("--json parses to one entry per family", () => {
    const result = run(["families", "--json"]);
    expect(result.status).toBe(0);
    const rows = JSON.parse(result.stdout) as {
      family: string;
      primitive: string;
      drivers: string[];
      docs: string;
    }[];
    expect(rows.find((row) => row.family === "rail")).toEqual({
      family: "rail",
      primitive: "Rail",
      drivers: ["route", "scrollspy", "static"],
      docs: "https://brand.hmziq.rs/docs/components/rail/",
    });
  });
});

describe("registration", () => {
  test("the new commands appear in --help", () => {
    const result = run(["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/^ {2}find {5}/m);
    expect(result.stdout).toMatch(/^ {2}show {5}/m);
    expect(result.stdout).toMatch(/^ {2}families/m);
  });

  test("find --help prints its usage", () => {
    const result = run(["find", "--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Usage: hmziq-brand find <need>");
  });

  test("show --all aliases --framework all", () => {
    const dir = makeProjectDir({ "AGENTS.md": "Framework: astro\n" });
    const withAll = run(["show", "Rail", "--all", "--compact"], dir);
    const withFlag = run(["show", "Rail", "--framework", "all", "--compact"], dir);
    expect(withAll.status).toBe(0);
    expect(withAll.stdout).toBe(withFlag.stdout);
    expect(withAll.stdout).toContain("@hmziqrs/brand-svelte/");
    expect(withAll.stdout).toContain("@hmziqrs/brand-astro/");
  });
});
