import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { isBusy, type Browser, type PageError, type View } from "../src/cli/review/browser.ts";
import { capture, captureAll, realErrors, tileOffsets } from "../src/cli/review/capture.ts";
import { measureLayout, type Layout } from "../src/cli/review/layout.ts";
import { findPages } from "../src/cli/review/pages.ts";
import { serveBuild } from "../src/cli/review/server.ts";
import { sheetHtml, writeSheets } from "../src/cli/review/sheet.ts";
import { defaultReferences, outputDir, runReview } from "../src/cli/review.ts";

let root = "";
let counter = 0;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "brand-review-"));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

function build(paths: readonly string[], home = ""): string {
  counter++;
  const dir = join(root, `case-${counter}`);
  for (const path of paths) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(
      join(dir, path),
      path === "index.html" ? `<html><body>${home}</body></html>` : "<html><body>x</body></html>",
    );
  }
  return dir;
}

async function detect(dir: string, built: boolean) {
  const server = await serveBuild(dir);
  try {
    const { readBuild } = await import("../src/build-files.ts");
    const found = await findPages(server.origin, built ? readBuild(dir).pages : undefined);
    return { missing: found.missing, targets: found.targets.map(({ name, path }) => [name, path]) };
  } finally {
    server.close();
  }
}

describe("page detection", () => {
  test("finds every page type in a build", async () => {
    const pages = ["index.html", "docs/start/index.html", "blog/index.html", "blog/tags/a/index.html"];
    const dir = build([...pages, "blog/hello/index.html", "changelog/index.html", "404.html"]);
    expect(await detect(dir, true)).toEqual({
      missing: [],
      targets: [
        ["home", "/"],
        ["docs", "/docs/start/"],
        ["blog-index", "/blog/"],
        ["blog-post", "/blog/hello/"],
        ["changelog", "/changelog/"],
        ["404", "/hmziq-brand-review-missing-page/"],
      ],
    });
  });

  test("reads a remote sitemap and takes home as the index of a blog", async () => {
    const dir = build(["index.html", "posts/one/index.html"], '<ul data-slot="post-list"></ul>');
    writeFileSync(
      join(dir, "sitemap-index.xml"),
      "<sitemapindex><loc>https://a.test/sitemap-0.xml</loc></sitemapindex>",
    );
    writeFileSync(join(dir, "sitemap-0.xml"), "<urlset><loc>https://a.test/posts/one/</loc></urlset>");
    expect(await detect(dir, false)).toEqual({
      missing: ["docs", "changelog", "404"],
      targets: [
        ["home", "/"],
        ["blog-index", "/"],
        ["blog-post", "/posts/one/"],
      ],
    });
  });
});

test("the server answers 404 with the site's page, follows _redirects and honours a base path", async () => {
  const dir = build(["index.html", "404.html"]);
  writeFileSync(join(dir, "_redirects"), "/old /new 301\n");
  const server = await serveBuild(dir, "/kit");
  const get = (path: string) => fetch(`${server.origin}${path}`, { redirect: "manual" });
  expect((await get("/kit/")).status).toBe(200);
  expect((await get("/kit/nope")).status).toBe(404);
  expect((await get("/")).status).toBe(404);
  const moved = await get("/kit/old");
  expect([moved.status, moved.headers.get("location")]).toEqual([301, "/new"]);
  server.close();
});

describe("tiles", () => {
  test("cover the page down to its end and leave room for the sticky header", () => {
    expect(tileOffsets(500, 900)).toEqual([0]);
    expect(tileOffsets(2600, 900)).toEqual([0, 820, 1640, 1700]);
  });
});

const target = { name: "home", path: "/", url: "http://a.test/", notFound: false };

describe("console errors", () => {
  test("keep real errors once", () => {
    expect(realErrors([{ text: "boom" }, { text: "boom" }], target)).toEqual(["boom"]);
  });

  test("drop analytics and the 404 page's own status", () => {
    const lost = { ...target, notFound: true };
    const own = { text: "Failed to load resource: 404", url: lost.url };
    expect(realErrors([own, { text: "x", url: "https://www.googletagmanager.com/gtag" }], lost)).toEqual([]);
    expect(realErrors([own], target)).toHaveLength(1);
    expect(realErrors([{ ...own, url: "http://a.test/gone.js" }], lost)).toHaveLength(1);
  });
});

const calm: Layout = { split: [], plainGlass: [], nestedGlass: [] };

function fakeBrowser(
  answer: { height: number; overflow: number; culprit: string },
  errors: PageError[] = [],
  layout: Layout = calm,
) {
  const shots: string[] = [];
  const browser: Browser = {
    name: "playwright",
    tabs: 1,
    tab: () =>
      Promise.resolve({
        open: () => Promise.resolve(),
        evaluate: (script) => {
          if (script === measureLayout) return Promise.resolve(JSON.stringify(layout));
          return Promise.resolve(script.includes("scrollHeight") ? JSON.stringify(answer) : true);
        },
        screenshot: (path) => {
          shots.push(path);
          return Promise.resolve();
        },
        errors: () => Promise.resolve(errors),
        close: () => Promise.resolve(),
      }),
    close: () => Promise.resolve(),
  };
  return { browser, shots };
}

const view: View = { width: 1440, height: 900, theme: "dark" };

const BUSY = "agent-browser screenshot: Resource temporarily unavailable (os error 35)";

function failingBrowser(fails: (path: string, tries: number) => boolean) {
  const { browser } = fakeBrowser({ height: 900, overflow: 0, culprit: "" });
  const tries = new Map<string, number>();
  const tab = async () => ({
    ...(await browser.tab(view)),
    screenshot: (path: string) => {
      const count = (tries.get(path) ?? 0) + 1;
      tries.set(path, count);
      return fails(path, count) ? Promise.reject(new Error(BUSY)) : Promise.resolve();
    },
  });
  return { browser: { ...browser, tab }, tries };
}

test("a single agent-browser command is tried again only when the system was busy", () => {
  expect(isBusy(new Error(BUSY))).toBe(true);
  expect(isBusy(new Error("agent-browser open: net::ERR_CONNECTION_REFUSED"))).toBe(false);
});

describe("failed captures", () => {
  const jobs = ["one", "two"].map((name) => ({
    site: "site",
    target: { ...target, name, path: `/${name}/` },
    view,
    dir: "/out",
    maxTiles: 2,
  }));

  test("are tried again", async () => {
    const { browser } = failingBrowser((path, count) => path.endsWith("one-1440-dark-01.png") && count < 3);
    const { captures, failures } = await captureAll(browser, jobs, [0, 0]);
    expect(captures).toHaveLength(2);
    expect(failures).toEqual([]);
  });

  test("are named when they keep failing, and the other pages are kept", async () => {
    const { browser, tries } = failingBrowser((path) => path.includes("one"));
    const { captures, failures } = await captureAll(browser, jobs, [0, 0]);
    expect(captures.map(({ shots }) => shots.target.name)).toEqual(["two"]);
    expect(failures).toEqual([{ what: "site /one/ at 1440 dark", reason: BUSY }]);
    expect(tries.get("/out/one-1440-dark-01.png")).toBe(3);
  });
});

describe("capture", () => {
  const job = { site: "site", target, view, dir: "/out", maxTiles: 2 };

  test("reports split headings and misplaced glass once, at desktop width in dark", async () => {
    const layout: Layout = { split: ["Why"], plainGlass: ["Panel"], nestedGlass: ["Inner"] };
    const { browser } = fakeBrowser({ height: 900, overflow: 0, culprit: "" }, [], layout);
    expect((await capture(browser, job)).problems).toEqual([
      '/ at 1440 dark: heading "Why" has its text beside it; put the heading above its content',
      '/ at 1440 dark: glass "Panel" sits on the plain page; put it over a material, picture or video',
      '/ at 1440 dark: glass "Inner" sits inside glass; drop the inner one',
    ]);
    expect((await capture(browser, { ...job, view: { ...view, width: 390 } })).problems).toEqual([]);
    expect((await capture(browser, { ...job, view: { ...view, theme: "light" } })).problems).toEqual([]);
  });

  test("names the wide element and the console error, and counts tiles left out", async () => {
    const { browser, shots } = fakeBrowser({ height: 4000, overflow: 12, culprit: "<pre>" }, [{ text: "boom" }]);
    const result = await capture(browser, job);
    expect(result.problems).toEqual([
      "/ at 1440 dark: page scrolls sideways by 12px; first wide element <pre>",
      "/ at 1440 dark: console error: boom",
    ]);
    expect(result.unseenTiles).toBe(3);
    expect(shots).toEqual(["01", "02", "footer"].map((part) => `/out/home-1440-dark-${part}.png`));
    expect(result.shots.scrolled).toBe("/out/home-1440-dark-02.png");
  });

  test("reports nothing for a clean page", async () => {
    const { browser } = fakeBrowser({ height: 900, overflow: 0, culprit: "" });
    expect((await capture(browser, job)).problems).toEqual([]);
  });
});

describe("contact sheets", () => {
  test("put header with header and footer with footer, and escape labels", async () => {
    const out = join(root, "sheets-out");
    mkdirSync(out);
    const { browser, shots } = fakeBrowser({ height: 900, overflow: 0, culprit: "" });
    const shot = (site: string) => ({
      site,
      target,
      view,
      tiles: [join(out, site, "home-1440-dark-01.png")],
      footer: join(out, site, "home-1440-dark-footer.png"),
    });
    const { sheets, failures } = await writeSheets(browser, out, [shot("site"), shot("b.test")]);
    expect(failures).toEqual([]);
    expect(sheets.map((sheet) => sheet.part)).toEqual(["header", "footer"]);
    expect(shots).toEqual(sheets.map((sheet) => sheet.path));
    expect(await writeSheets(browser, out, [shot("site")])).toEqual({ sheets: [], failures: [] });
    expect(sheetHtml([{ label: "<b>", src: "/a.png" }], view, "footer")).toContain("&lt;b&gt;");
  });

  test("name a comparison image that cannot be drawn and go on", async () => {
    const out = join(root, "sheets-lost");
    mkdirSync(out);
    const { browser } = failingBrowser((path) => path.includes("sheets/home-1440-dark"));
    const shot = (site: string, width: number) => ({
      site,
      target,
      view: { ...view, width },
      tiles: [join(out, site, "01.png")],
    });
    const shots = [1440, 390].flatMap((width) => [shot("site", width), shot("b.test", width)]);
    const { sheets, failures } = await writeSheets(browser, out, shots, [0]);
    expect(sheets.map(({ path }) => path)).toEqual([join(out, "sheets/home-390-dark-header.png")]);
    expect(failures).toEqual([{ what: "comparison image home-1440-dark", reason: BUSY }]);
  });
});

describe("command", () => {
  async function output(argv: string[], cwd: string) {
    const lines: string[] = [];
    const { error, log } = console;
    console.error = (...args: unknown[]) => void lines.push(args.join(" "));
    console.log = (...args: unknown[]) => void lines.push(args.join(" "));
    try {
      return { status: await runReview(argv, cwd), text: lines.join("\n") };
    } finally {
      console.error = error;
      console.log = log;
    }
  }

  test.each([
    ["--url", "ftp://a.test"],
    ["--path", "docs"],
    ["--max-tiles", "1"],
    ["--browser", "safari"],
  ])("rejects %s %s", async (flag, value) => {
    expect((await output([flag, value], root)).status).toBe(2);
  });

  test("says how to get a built site", async () => {
    const empty = build(["readme.txt"]);
    const result = await output([], empty);
    expect(result).toEqual({
      status: 2,
      text: "No built site found. Build it first, or pass --html <dir> or --url <url>.",
    });
  });

  test("gives one install instruction when no browser is found", async () => {
    const dir = build(["dist/index.html"]);
    const { PATH } = process.env;
    process.env.PATH = "";
    try {
      const result = await output(["--browser", "agent-browser"], dir);
      expect(result.status).toBe(2);
      expect(result.text).toContain("bun add -D playwright && bunx playwright install chromium");
      expect(existsSync(join(dir, "review"))).toBe(false);
    } finally {
      process.env.PATH = PATH;
    }
  });

  test("--out ignores its images but keeps a .gitignore that is there", () => {
    const fresh = outputDir({ out: "shots" }, build(["readme.txt"]));
    expect(readFileSync(join(fresh, ".gitignore"), "utf8")).toBe("*\n");
    const project = build(["readme.txt"]);
    writeFileSync(join(project, ".gitignore"), "node_modules\n");
    expect(outputDir({ out: "." }, project)).toBe(project);
    expect(readFileSync(join(project, ".gitignore"), "utf8")).toBe("node_modules\n");
  });

  test("the reference sites are the ones the docs and the skill name", () => {
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    const skill = readFileSync(new URL("../../../skills/brand-migrate/SKILL.md", import.meta.url), "utf8");
    for (const { url } of defaultReferences) {
      expect(readme).toContain(url);
      expect(skill).toContain(url);
    }
    expect(defaultReferences.map(({ url }) => url)).not.toContain("https://gpui-starter.freeoxide.com");
  });

  test("the landing page reference is captured in full", () => {
    const landing = defaultReferences.find(({ url }) => url === "https://brand.hmziq.rs");
    expect(landing).toEqual({ url: "https://brand.hmziq.rs", pages: ["home"], tiles: Number.POSITIVE_INFINITY });
  });
});
