import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { checkBuiltHtml } from "../integration/check.ts";
import { defineSite, type Site } from "@hmziqrs/brand-core/site";
import type { AstroIntegrationLogger } from "astro";

let dir = "";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "brand-astro-check-"));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const write = (root: string, path: string, text: string): string => {
  const file = join(root, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return file;
};

const page = (main: string) =>
  `<!doctype html><html><body><header data-slot="nav-bar"><nav><a>Blog</a></nav></header><main>${main}</main></body></html>`;

async function expectRejectsMessage(promise: Promise<unknown>, text: string): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(error instanceof Error ? error.message : String(error)).toContain(text);
    return;
  }
  throw new Error(`Expected promise to reject with "${text}"`);
}

type Messages = { info: string[]; warn: string[] };

const fake = (): { logger: AstroIntegrationLogger; messages: Messages } => {
  const messages: Messages = { info: [], warn: [] };
  const logger = {
    info: (message: string) => {
      messages.info.push(message);
    },
    warn: (message: string) => {
      messages.warn.push(message);
    },
  } as unknown as AstroIntegrationLogger;
  return { logger, messages };
};

const fixture = (name: string, config: unknown, pages: Record<string, string>): string => {
  const root = join(dir, name);
  mkdirSync(join(root, ".git"), { recursive: true });
  write(root, "src/index.ts", "export const a = 1;\n");
  write(root, "brand.config.json", JSON.stringify(config));
  for (const [path, html] of Object.entries(pages)) write(root, path, html);
  return root;
};

const check = (root: string, level: "warn" | "error" = "error", site: Site | null = null) => {
  const { logger, messages } = fake();
  return { run: checkBuiltHtml({ dir: pathToFileURL(join(root, "dist") + "/"), root, level, site, logger }), messages };
};

describe("checkBuiltHtml", () => {
  test("warns about a missing file, since a later build step can still add it", async () => {
    const root = fixture(
      "missing-asset",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["missing-asset"] }] },
      { "dist/index.html": page('<h1>Title</h1><img src="/gone.png">') },
    );
    const { run, messages } = check(root);
    await run;
    expect(messages.warn).toHaveLength(1);
    expect(messages.warn[0]).toContain("/gone.png");
  });

  test("fails on a docs search with nothing to search", async () => {
    const root = fixture(
      "empty-search",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["empty-search"] }] },
      { "dist/index.html": page('<h1>Title</h1><div data-docs-search-panel data-items="[]"></div>') },
    );
    const { run } = check(root);
    await expectRejectsMessage(run, "empty-search");
  });

  test("knows the site's family, so an icon without its material is reported", async () => {
    const root = fixture(
      "flat-mark",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["flat-mark"] }] },
      { "dist/index.html": page("<h1>Title</h1>").replace("<nav>", '<nav><span data-slot="mark">Ab</span>') },
    );
    const site = defineSite({
      id: "sample",
      url: "https://example.com",
      name: "Sample",
      description: "A sample site.",
      family: {
        sites: [{ id: "sample", name: "Sample", url: "https://example.com", symbol: "Ab", material: "copper-sweep" }],
      },
    });
    await check(root).run;
    await expectRejectsMessage(check(root, "error", site).run, "flat-mark");
  });

  test("honors the owning scope's exemption for built pages", async () => {
    const root = fixture(
      "exempt",
      {
        scopes: [
          { name: "web", paths: ["src"], html: "dist", rules: ["above-h1"], exempt: { "above-h1": ["dist/og/**"] } },
        ],
      },
      {
        "dist/index.html": page("<h1>Title</h1>"),
        "dist/og/card.html": page("<p>Above</p><h1>Title</h1>"),
      },
    );
    const { run, messages } = check(root);
    await run;
    expect(messages.info).toContain("Built pages follow the brand rules.");
    expect(messages.warn).toEqual([]);
  });

  test("reports a built page the owning scope covers", async () => {
    const root = fixture(
      "reports",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"] }] },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run } = check(root);
    await expectRejectsMessage(run, "above-h1");
  });

  test("scope warn rules downgrade findings to warnings", async () => {
    const root = fixture(
      "warn",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"], warn: ["above-h1"] }] },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run, messages } = check(root);
    await run;
    expect(messages.warn).toHaveLength(1);
    expect(messages.warn[0]).toContain("above-h1");
  });

  test("check: warn logs instead of throwing", async () => {
    const root = fixture(
      "level-warn",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"] }] },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run, messages } = check(root, "warn");
    await run;
    expect(messages.warn).toHaveLength(1);
    expect(messages.warn[0]).toContain("above-h1");
  });

  test("skips when the owning scope runs no HTML rule", async () => {
    const root = fixture(
      "no-html-rule",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["colors"] }] },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run, messages } = check(root);
    await run;
    expect(messages.info[0]).toContain("no brand scope owning");
    expect(messages.warn).toEqual([]);
  });

  test("does not fall back to the default HTML rules when scopes declare no html", async () => {
    const root = fixture(
      "no-html",
      { scopes: [{ name: "web", paths: ["src"], rules: ["above-h1"] }] },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run, messages } = check(root);
    await run;
    expect(messages.info[0]).toContain("no brand scope declares html");
    expect(messages.warn).toEqual([]);
  });

  test("loads a TypeScript brand config", async () => {
    const root = join(dir, "ts-config");
    mkdirSync(join(root, ".git"), { recursive: true });
    write(root, "src/index.ts", "export const a = 1;\n");
    write(
      root,
      "brand.config.ts",
      'export default { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"] }] };\n',
    );
    write(root, "dist/index.html", page("<p>Above</p><h1>Title</h1>"));
    const { run } = check(root);
    await expectRejectsMessage(run, "above-h1");
  });

  test("loads an mjs brand config", async () => {
    const root = join(dir, "mjs-config");
    mkdirSync(join(root, ".git"), { recursive: true });
    write(root, "src/index.ts", "export const a = 1;\n");
    write(
      root,
      "brand.config.mjs",
      'export default { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"] }] };\n',
    );
    write(root, "dist/index.html", page("<p>Above</p><h1>Title</h1>"));
    const { run } = check(root);
    await expectRejectsMessage(run, "above-h1");
  });

  test("a warn in one owning scope does not downgrade another owner's error", async () => {
    const root = fixture(
      "two-scope-warn",
      {
        scopes: [
          { name: "a", paths: ["src"], html: "dist", rules: ["above-h1"], warn: ["above-h1"] },
          { name: "b", paths: ["src"], html: "dist", rules: ["above-h1"] },
        ],
      },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run } = check(root);
    await expectRejectsMessage(run, "1 brand rule finding");
  });

  test("checks only the scope's html subfolder", async () => {
    const root = fixture(
      "html-subdir",
      { scopes: [{ name: "blog", paths: ["src"], html: "dist/blog", rules: ["above-h1"] }] },
      {
        "dist/blog/index.html": page("<h1>Title</h1>"),
        "dist/og/card.html": page("<p>Above</p><h1>Title</h1>"),
      },
    );
    const { run, messages } = check(root);
    await run;
    expect(messages.info).toContain("Built pages follow the brand rules.");
    expect(messages.warn).toEqual([]);
  });

  test("reports a violation inside the scope's html subfolder", async () => {
    const root = fixture(
      "html-subdir-report",
      { scopes: [{ name: "blog", paths: ["src"], html: "dist/blog", rules: ["above-h1"] }] },
      { "dist/blog/post.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run } = check(root);
    await expectRejectsMessage(run, "above-h1");
  });

  test("skips a scope whose html directory is missing", async () => {
    const root = fixture(
      "html-subdir-missing",
      { scopes: [{ name: "blog", paths: ["src"], html: "dist/blog", rules: ["above-h1"] }] },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run, messages } = check(root);
    await run;
    expect(messages.info[0]).toContain("no built pages directory");
    expect(messages.warn).toEqual([]);
  });

  test("an exemption in one owning scope does not hide another owner's error", async () => {
    const root = fixture(
      "two-scope-exempt",
      {
        scopes: [
          { name: "a", paths: ["src"], html: "dist", rules: ["above-h1"], exempt: { "above-h1": ["dist/**"] } },
          { name: "b", paths: ["src"], html: "dist", rules: ["above-h1"] },
        ],
      },
      { "dist/index.html": page("<p>Above</p><h1>Title</h1>") },
    );
    const { run } = check(root);
    await expectRejectsMessage(run, "above-h1");
  });

  test("ignores a stylesheet the integration does not use", async () => {
    const root = fixture(
      "sheet-unused",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"], stylesheet: "src/nope.css" }] },
      { "dist/index.html": page("<h1>Title</h1>") },
    );
    const { run, messages } = check(root, "warn");
    await run;
    expect(messages.info).toContain("Built pages follow the brand rules.");
    expect(messages.warn).toEqual([]);
  });

  test("logs a config error at warn level instead of crashing", async () => {
    const root = fixture(
      "bad-config-warn",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"], nope: 1 }] },
      { "dist/index.html": page("<h1>Title</h1>") },
    );
    const { run, messages } = check(root, "warn");
    await run;
    expect(messages.warn).toHaveLength(1);
    expect(messages.warn[0]).toContain("nope is unknown");
  });

  test("fails the build on a config error at error level", async () => {
    const root = fixture(
      "bad-config-error",
      { scopes: [{ name: "web", paths: ["src"], html: "dist", rules: ["above-h1"], nope: 1 }] },
      { "dist/index.html": page("<h1>Title</h1>") },
    );
    await expectRejectsMessage(check(root, "error").run, "nope is unknown");
  });
});
