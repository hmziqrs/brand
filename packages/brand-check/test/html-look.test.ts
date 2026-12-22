import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkHtml, type HtmlRule } from "../index.ts";

let root = "";
let counter = 0;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-look-"));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

function build(files: Record<string, string>): string {
  counter++;
  const dir = join(root, `case-${counter}`);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

const run = (rule: HtmlRule, body: string) =>
  checkHtml(build({ "index.html": `<html lang="en"><body>${body}</body></html>` }), { rules: [rule] });

const snippets = async (rule: HtmlRule, body: string): Promise<(string | undefined)[]> =>
  (await run(rule, body)).map((finding) => finding.snippet);

describe("sticky-nav", () => {
  test("reports a site header that scrolls away", async () => {
    const [finding] = await run("sticky-nav", '<header data-slot="nav-bar"></header>');
    expect(finding?.message).toContain("set sticky on NavBar");
  });

  test("accepts data-sticky and a sticky wrapper", async () => {
    expect(await run("sticky-nav", '<header data-slot="nav-bar" data-sticky></header>')).toEqual([]);
    expect(await run("sticky-nav", '<div class="sticky top-0"><header data-slot="nav-bar"></header></div>')).toEqual(
      [],
    );
  });

  test("reads data-sticky written as true or false", async () => {
    const header = (sticky: string) => `<header data-slot="nav-bar" data-sticky="${sticky}"></header>`;
    expect(await run("sticky-nav", header("true"))).toEqual([]);
    expect(await run("sticky-nav", header("false"))).toHaveLength(1);
  });

  test("ignores a demo header inside main", async () => {
    expect(await run("sticky-nav", '<main><header data-slot="nav-bar"></header></main>')).toEqual([]);
  });
});

describe("flat-mark", () => {
  const footer = (mark: string) =>
    `<footer data-slot="site-footer"><div data-slot="footer-family"><a href="https://a.test">${mark}</a></div></footer>`;

  test("reports a family mark without a material", async () => {
    expect(await snippets("flat-mark", footer('<span data-slot="mark">Hq</span>'))).toEqual(["Hq https://a.test"]);
  });

  test("accepts a mark with a material and a flat mark outside the family row", async () => {
    expect(await run("flat-mark", footer('<span data-slot="mark" data-material="kitchen">Hq</span>'))).toEqual([]);
    expect(await run("flat-mark", '<header><span data-slot="mark">Hq</span></header>')).toEqual([]);
  });
});

describe("flat-mark on the site's own mark", () => {
  const ownMark = (mark: string) =>
    build({ "index.html": `<html><body><header data-slot="nav-bar">${mark}</header></body></html>` });

  test("reports it once the site has a material", async () => {
    const dir = ownMark('<span data-slot="mark">Gs</span>');
    const found = await checkHtml(dir, { rules: ["flat-mark"], siteMaterial: "copper-sweep" });
    expect(found.map((finding) => finding.snippet)).toEqual(["Gs"]);
    expect(await checkHtml(dir, { rules: ["flat-mark"] })).toEqual([]);
  });

  test("accepts a textured one", async () => {
    const dir = ownMark('<span data-slot="mark" data-material="copper-sweep">Gs</span>');
    expect(await checkHtml(dir, { rules: ["flat-mark"], siteMaterial: "copper-sweep" })).toEqual([]);
  });
});

describe("section-lede", () => {
  const head = (tag: string) =>
    `<div data-slot="section-head"><${tag}>Why</${tag}><p data-slot="section-head-lede">Because.</p></div>`;

  test("reports a lede under a section heading", async () => {
    expect(await snippets("section-lede", head("h2"))).toEqual(["Because."]);
  });

  test("accepts page titles, page intros and articles", async () => {
    expect(await run("section-lede", head("h1"))).toEqual([]);
    expect(await run("section-lede", `<div data-slot="page-intro">${head("h2")}</div>`)).toEqual([]);
    expect(await run("section-lede", `<article>${head("h2")}</article>`)).toEqual([]);
    expect(await run("section-lede", "<h2>Why</h2><p>Body text.</p>")).toEqual([]);
  });
});

describe("gray-band", () => {
  test("reports a gray band by its heading", async () => {
    expect(await snippets("gray-band", '<section data-band="gray"><h2>Limits</h2></section>')).toEqual([
      'data-band="gray" Limits',
    ]);
  });

  test("accepts other bands", async () => {
    expect(await run("gray-band", '<section data-band="brand"><h2>Limits</h2></section>')).toEqual([]);
  });
});

describe("post-rows", () => {
  test.each(["rows", "list", "archive"])("reports a post list drawn as %s", async (variant) => {
    expect(await snippets("post-rows", `<ul data-slot="post-list" data-variant="${variant}"></ul>`)).toEqual([
      `data-variant="${variant}"`,
    ]);
  });

  test.each(["pictures", "cards"])("accepts %s", async (variant) => {
    expect(await run("post-rows", `<ul data-slot="post-list" data-variant="${variant}"></ul>`)).toEqual([]);
  });
});

describe("empty-link", () => {
  test("reports links and buttons with no accessible name", async () => {
    const body = '<a href="/x"><svg></svg></a><button type="button"><img src="a.png" alt=""></button>';
    expect(await snippets("empty-link", body)).toEqual(['<a href="/x">', '<button type="button">']);
  });

  test.each([
    '<a href="/x">Docs</a>',
    '<a href="/x" aria-label="GitHub"><svg></svg></a>',
    '<a href="/x"><img src="a.png" alt="Home"></a>',
    '<button title="Close"></button>',
    '<span id="t">Menu</span><button aria-labelledby="t"></button>',
    '<label for="s">Dark mode</label><button id="s" role="switch"></button>',
    '<div aria-hidden="true"><a href="/x"></a></div>',
    '<a id="anchor"></a>',
  ])("accepts %s", async (body) => {
    expect(await run("empty-link", body)).toEqual([]);
  });
});

test("the same finding on several pages is reported once with a page count", async () => {
  const page = '<html><body><header data-slot="nav-bar"></header></body></html>';
  const dir = build({ "index.html": page, "a/index.html": page, "b/index.html": page });
  const found = await checkHtml(dir, { rules: ["sticky-nav"] });
  expect(found).toHaveLength(1);
  expect(found[0]?.file).toBe(join(dir, "index.html"));
  expect(found[0]?.snippet).toContain("(and 2 more pages: /a/, /b/)");
});
