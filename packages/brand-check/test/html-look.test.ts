import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkHtml, type HtmlRule } from "../index.ts";
import { flatMarkMessage, texturedMarkMessage } from "../src/rules/look.ts";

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
  const family = [
    { symbol: "Gs", material: "copper-sweep" },
    { symbol: "Hq", material: null },
  ];
  const marks = async (html: string) => {
    const dir = build({
      "index.html": `<html><body><footer data-slot="site-footer"><a href="https://a.test">${html}</a></footer></body></html>`,
    });
    const found = await checkHtml(dir, { rules: ["flat-mark"], family });
    return found.map(({ message, snippet }) => [message, snippet]);
  };
  const flat = (symbol: string) => `<span data-slot="mark">${symbol}<span>.</span></span>`;
  const textured = (symbol: string) => `<span data-slot="mark" data-material="copper-sweep">${symbol}</span>`;

  test("reports a flat mark whose family entry has a material", async () => {
    expect(await marks(flat("Gs"))).toEqual([[flatMarkMessage, "Gs https://a.test"]]);
  });

  test("reports a textured mark whose family entry has none", async () => {
    expect(await marks(textured("Hq"))).toEqual([[texturedMarkMessage, "Hq https://a.test"]]);
  });

  test("accepts marks that match their entry, and marks outside the family", async () => {
    expect(await marks(textured("Gs") + flat("Hq") + flat("Zz") + textured("Zz"))).toEqual([]);
  });

  test("says nothing when the family is unknown", async () => {
    expect(await run("flat-mark", `<header data-slot="nav-bar">${flat("Gs")}</header>`)).toEqual([]);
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

  test("reports a heading anchor whose only name is its # sign", async () => {
    const body = '<h2 id="a">A<a href="#a"><span class="sr-only"></span>#</a></h2>';
    expect(await snippets("empty-link", body)).toEqual(['<a href="#a">']);
  });

  test("reports a checkbox that no label names", async () => {
    const box = '<button type="button" role="checkbox" data-id="rtl"><input hidden></button>';
    expect(await snippets("empty-link", box)).toEqual(['<button type="button">']);
    expect(await snippets("empty-link", `<label for="other">Other</label>${box}`)).toEqual(['<button type="button">']);
    expect(await snippets("empty-link", `<label for="rtl"></label>${box}`)).toEqual(['<button type="button">']);
  });

  test.each([
    '<h2 id="a">A<a href="#a" aria-label="A">#</a></h2>',
    '<a href="/languages/c-sharp">C#</a>',
    '<a href="/x">Docs</a>',
    '<a href="/x" aria-label="GitHub"><svg></svg></a>',
    '<a href="/x"><img src="a.png" alt="Home"></a>',
    '<button title="Close"></button>',
    '<span id="t">Menu</span><button aria-labelledby="t"></button>',
    '<label for="s">Dark mode</label><button id="s" role="switch"></button>',
    '<label for="rtl">Right to left</label><button role="checkbox" data-id="rtl"><input hidden></button>',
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
