import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkHtml, type HtmlRule } from "../index.ts";
import { readBuild } from "../src/build-files.ts";

let root = "";
let counter = 0;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-site-"));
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

async function check(rule: HtmlRule, files: Record<string, string>, finished = true) {
  const dir = build(files);
  const found = await checkHtml(dir, { rules: [rule], finished });
  return found.map((finding) => ({
    file: finding.file.slice(dir.length + 1),
    text: `${finding.message} | ${finding.snippet}`,
  }));
}

type Look = {
  lang?: string;
  links?: [string, string][];
  cta?: string;
  maker?: string;
  backdrop?: string;
  variant?: string;
  column?: string;
  current?: string;
};

function chrome(look: Look = {}): string {
  const links = look.links ?? [
    ["Docs", "/docs/"],
    ["Blog", "/blog/"],
  ];
  const nav = links
    .map(([label, href]) => {
      const active = href === look.current ? ' aria-current="page" data-active' : "";
      return `<a data-slot="navigation-menu-link" href="${href}"${active}>${label}</a>`;
    })
    .join("");
  return `<html lang="${look.lang ?? "en"}"><head><link rel="canonical" href="https://a.test/"></head><body>
<header data-slot="nav-bar"><a href="/"><span data-slot="wordmark">a</span><span>${look.maker ?? "by b"}</span></a>
<nav>${nav}</nav><a data-slot="button" data-variant="default" href="${look.cta ?? "/start/"}">Start</a></header>
<main><h1>Page</h1></main>
<footer data-slot="site-footer" data-variant="${look.variant ?? "columns"}" data-backdrop="${look.backdrop ?? "dither"}">
<nav data-slot="footer-columns"><div><h2>${look.column ?? "Product"}</h2><a href="/docs/">Docs</a></div></nav></footer></body></html>`;
}

describe("site-chrome", () => {
  test.each<[string, Look]>([
    ["header links", { links: [["Docs", "/docs/"]] }],
    ["header CTA", { cta: "/other/" }],
    ["header wordmark and maker", { maker: "" }],
    ["footer variant", { variant: "minimal" }],
    ["footer backdrop", { backdrop: "none" }],
    ["footer columns", { column: "More" }],
  ])("reports %s that differ from home", async (aspect, look) => {
    const found = await check("site-chrome", { "index.html": chrome(), "docs/index.html": chrome(look) });
    expect(found.map((finding) => finding.file)).toEqual(["docs/index.html"]);
    expect(found[0]?.text).toStartWith(`${aspect} differ from /`);
  });

  test("reports a page and a 404 without the site header and footer", async () => {
    const bare = "<html><body><main><h1>Lost</h1></main></body></html>";
    const found = await check("site-chrome", { "index.html": chrome(), "404.html": bare });
    expect(found.map((finding) => finding.text.split(";")[0])).toEqual([
      "page has no site header",
      "page has no site footer",
    ]);
  });

  test("ignores the active link, redirect stubs and pages with matching chrome", async () => {
    const stub =
      '<html><head><meta http-equiv="refresh" content="0;url=/"></head><body><a href="/">Go</a></body></html>';
    const files = { "index.html": chrome(), "docs/index.html": chrome({ current: "/docs/" }), "old/index.html": stub };
    expect(await check("site-chrome", files)).toEqual([]);
  });

  test("ignores translated labels and locale prefixes but not a missing link", async () => {
    const translated: [string, string][] = [
      ["وثائق", "/ar/docs/"],
      ["مدونة", "/ar/blog/"],
    ];
    const ok = {
      "index.html": chrome(),
      "ar/index.html": chrome({ lang: "ar", links: translated, cta: "/ar/start/" }),
    };
    expect(await check("site-chrome", ok)).toEqual([]);
    const short = chrome({ lang: "ar", links: translated.slice(0, 1), cta: "/ar/start/" });
    const found = await check("site-chrome", { "index.html": chrome(), "ar/index.html": short });
    expect(found[0]?.text).toStartWith("header links differ from /");
  });
});

const meta = (title: string, extra = "") =>
  `<html lang="en"><head><title>${title}</title>${extra}</head><body><main><h1>x</h1></main></body></html>`;

describe("unique-title", () => {
  test("reports the second indexable page with a title", async () => {
    const found = await check("unique-title", {
      "index.html": meta("Home"),
      "a/index.html": meta("Same"),
      "b/index.html": meta("Same"),
    });
    expect(found).toHaveLength(1);
    expect(found[0]?.text).toContain('"Same" is also the title of /a/');
  });

  test("ignores noindex pages, pages with another canonical and other languages", async () => {
    const files = {
      "index.html": meta("Same"),
      "a/index.html": meta("Same", '<meta name="robots" content="noindex">'),
      "b/index.html": meta("Same", '<link rel="canonical" href="https://a.test/">'),
      "ar/index.html": meta("Same").replace('lang="en"', 'lang="ar"'),
    };
    expect(await check("unique-title", files)).toEqual([]);
  });
});

describe("shared-og", () => {
  const og = (name: string) => `<meta property="og:image" content="https://a.test/${name}.png">`;

  test("reports a page using home's social image", async () => {
    const found = await check("shared-og", {
      "index.html": meta("Home", og("home")),
      "a/index.html": meta("A", og("home")),
    });
    expect(found.map((finding) => finding.file)).toEqual(["a/index.html"]);
  });

  test("accepts a page with its own image and a 404 with home's", async () => {
    const files = {
      "index.html": meta("Home", og("home")),
      "a/index.html": meta("A", og("a")),
      "404.html": meta("Lost", og("home")),
    };
    expect(await check("shared-og", files)).toEqual([]);
  });
});

describe("missing-asset", () => {
  const page = (body: string, head = "") =>
    `<html><head><link rel="canonical" href="https://a.test/">${head}</head><body>${body}</body></html>`;

  test.each([
    ['<img src="/gone.png">', "", "img /gone.png"],
    ['<a href="/gone/">x</a>', "", "a /gone/"],
    ['<img srcset="/ok.png 1x, /gone.png 2x">', "", "img /gone.png"],
    ["", '<meta property="og:image" content="https://a.test/gone.png">', "meta https://a.test/gone.png"],
  ])("reports %s%s", async (body, head, snippet) => {
    const found = await check("missing-asset", { "index.html": page(body, head), "ok.png": "x" });
    expect(found).toHaveLength(1);
    expect(found[0]?.text).toEndWith(`| ${snippet}`);
  });

  test("accepts files, pages, redirects, other origins and hashes", async () => {
    const body =
      '<a href="/a/">a</a><a href="/a#top">a</a><a href="/old/x">old</a><a href="#top">t</a><a href="https://b.test/z">b</a><img src="/ok.png?v=1"><a href="mailto:a@b.test">m</a>';
    const files = { "index.html": page(body), "a/index.html": page(""), "ok.png": "x", _redirects: "/old/* /a/ 301\n" };
    expect(await check("missing-asset", files)).toEqual([]);
  });

  test("stays quiet for a build that is not finished", async () => {
    expect(await check("missing-asset", { "index.html": page('<img src="/gone.png">') }, false)).toEqual([]);
  });
});

describe("link-slash", () => {
  const page = (path: string, body = "") =>
    `<html><head><link rel="canonical" href="https://a.test${path}"></head><body>${body}</body></html>`;

  test("reports a link that drops the slash of the page's canonical path", async () => {
    const found = await check("link-slash", {
      "index.html": page("/", '<a href="/docs/submit">Go</a><a href="/docs/submit?x=1#y">Go</a>'),
      "docs/submit/index.html": page("/docs/submit/"),
    });
    expect(found.map((finding) => finding.text.split(" | ")[1])).toEqual([
      "/docs/submit (canonical /docs/submit/)",
      "/docs/submit?x=1#y (canonical /docs/submit/)",
    ]);
  });

  test("reads the address of the site from any page when the home page is not built", async () => {
    const link = '<a href="/base/docs/submit">Go</a><a href="https://a.test/base/docs/submit">Go</a>';
    const found = await check("link-slash", {
      "docs/index.html": page("/base/docs/", link),
      "docs/submit/index.html": page("/base/docs/submit/"),
    });
    expect(found).toHaveLength(2);
  });

  test("reports a slash on a site whose pages have none", async () => {
    const found = await check("link-slash", {
      "index.html": page("/", '<a href="/faq/">FAQ</a>'),
      "faq/index.html": page("/faq"),
    });
    expect(found).toHaveLength(1);
  });

  test("leaves matching links, files, other sites, redirects and pages with no canonical alone", async () => {
    const links = [
      "/",
      "/docs/submit/",
      "/docs/submit/#a",
      "/feed.xml",
      "https://b.test/docs/submit",
      "/old",
      "/bare",
      "#a",
    ];
    const files = {
      "index.html": page("/", links.map((href) => `<a href="${href}">Go</a>`).join("")),
      "docs/submit/index.html": page("/docs/submit/"),
      "feed.xml": "<rss/>",
      "old/index.html": '<html><head><meta http-equiv="refresh" content="0;url=/"></head></html>',
      "bare/index.html": "<html><body></body></html>",
    };
    expect(await check("link-slash", files)).toEqual([]);
  });
});

describe("empty-search", () => {
  const panel = (attributes: string) => `<html><body><div data-docs-search-panel ${attributes}></div></body></html>`;

  test.each(["", 'data-items="[]"', 'data-items="[]" data-index-url="/pagefind/pagefind.js"'])(
    "reports a search panel with %s",
    async (attributes) => {
      const [finding] = await check("empty-search", { "index.html": panel(attributes) });
      expect(finding?.text).toContain("docs search has nothing to search");
    },
  );

  test("reports an empty list even when the index is built", async () => {
    const files = {
      "index.html": panel('data-items="[]" data-index-url="/pagefind/pagefind.js"'),
      "pagefind/pagefind.js": "",
    };
    const [finding] = await check("empty-search", files);
    expect(finding?.text).toContain("docs search opens with an empty list");
  });

  test("accepts items or a built index", async () => {
    const items = "[{&quot;title&quot;:&quot;Start&quot;}]";
    expect(await check("empty-search", { "index.html": panel(`data-items="${items}"`) })).toEqual([]);
    const files = { "index.html": panel('data-index-url="/pagefind/pagefind.js"'), "pagefind/pagefind.js": "" };
    expect(await check("empty-search", files)).toEqual([]);
  });
});

describe("readBuild", () => {
  test("lists page paths and resolves files and redirects", () => {
    const dir = build({ "index.html": "", "a/index.html": "", "404.html": "", _redirects: "/old/:id /a/:id 301\n" });
    const found = readBuild(dir);
    expect(found.pages).toEqual(["/", "/404", "/a/"]);
    expect(found.fileFor("/a")).toBe(join(dir, "/a/index.html"));
    expect(found.fileFor("/../secret")).toBeUndefined();
    expect(found.redirectFor("/old/7")).toEqual({ to: "/a/7", status: 301 });
  });
});
