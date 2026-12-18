import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const bin = join(packageRoot, "bin/brand.ts");

function run(args: string[]) {
  const started = performance.now();
  const result = Bun.spawnSync([process.execPath, bin, ...args], {
    cwd: packageRoot,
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
});

describe("families", () => {
  test("lists the rail family with its primitive, drivers and docs URL", () => {
    const result = run(["families"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(
      "rail  Rail  drivers: route|scrollspy|static  https://brand.hmziq.rs/docs/components/rail/",
    );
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
});
