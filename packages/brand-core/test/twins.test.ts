import { describe, expect, it } from "bun:test";
import type { SiteEntry } from "../src/site-index";
import { markdownToPlain, pageMarkdown, pageText, twinEntries } from "../src/twins";

const site = { name: "Notes", url: "https://blog.example" };

const entry = (overrides: Partial<SiteEntry>): SiteEntry => ({
  slug: "hello",
  kind: "post",
  title: "Hello world",
  description: "First post",
  path: "/blog/hello/",
  locales: ["en", "ar"],
  body: "---\ntitle: Hello world\n---\nBody text",
  bodies: { ar: "Arabic body" },
  ...overrides,
});

describe("pageMarkdown", () => {
  it("writes a generated-from header, title, description, body, and footer", () => {
    const out = pageMarkdown({ site, entry: entry({}) });
    expect(out.startsWith("<!-- generated-from: https://blog.example/blog/hello/ -->")).toBe(true);
    expect(out).toContain("# Hello world");
    expect(out).toContain("First post");
    expect(out).toContain("Body text");
    expect(out).not.toContain("title: Hello world");
    expect(out).toContain("More from Notes");
  });

  it("resolves the localized title when the entry carries per-locale titles", () => {
    const localized = entry({ titles: { ar: "مرحبا بالعالم" } });
    expect(pageMarkdown({ site, entry: localized, locale: "ar" })).toContain("# مرحبا بالعالم");
    expect(pageMarkdown({ site, entry: localized, locale: "en" })).toContain("# Hello world");
    expect(pageMarkdown({ site, entry: localized })).toContain("# Hello world");
    expect(pageText({ site, entry: localized, locale: "ar" })).toContain("مرحبا بالعالم");
  });

  it("takes the footer words from moreLabel, as text or per locale", () => {
    const text = pageMarkdown({ site, entry: entry({}), moreLabel: "Read on" });
    expect(text).toContain("---\n\nRead on\n");
    expect(text).not.toContain("More from");
    const more = (locale: string | undefined) => `المزيد (${locale})`;
    expect(pageMarkdown({ site, entry: entry({}), locale: "ar", moreLabel: more })).toContain("المزيد (ar)");
    expect(pageText({ site, entry: entry({}), locale: "ar", moreLabel: more })).toContain("المزيد (ar)");
  });

  it("resolves the localized body", () => {
    const out = pageMarkdown({ site, entry: entry({}), locale: "ar" });
    expect(out).toContain("Arabic body");
    expect(out).not.toContain("Body text");
  });

  it("localizes the generated-from canonical URL using site.baseLocale and stays idempotent", () => {
    const ar = pageMarkdown({ site: { ...site, baseLocale: "en" }, entry: entry({}), locale: "ar" });
    expect(ar.startsWith("<!-- generated-from: https://blog.example/ar/blog/hello/ -->")).toBe(true);
    const alreadyLocalized = pageMarkdown({
      site: { ...site, baseLocale: "en" },
      entry: entry({ path: "/ar/blog/hello/" }),
      locale: "ar",
    });
    expect(alreadyLocalized.startsWith("<!-- generated-from: https://blog.example/ar/blog/hello/ -->")).toBe(true);
    const customBase = pageMarkdown({ site: { ...site, baseLocale: "ar" }, entry: entry({}), locale: "ar" });
    expect(customBase.startsWith("<!-- generated-from: https://blog.example/blog/hello/ -->")).toBe(true);
  });

  it("limits footer links to three index links", () => {
    const more = [1, 2, 3, 4].map((n) => entry({ slug: `p${n}`, title: `Post ${n}`, path: `/blog/p${n}/` }));
    const out = pageMarkdown({ site, entry: entry({}), more });
    expect(out).toContain("More from Notes");
    expect(out).toContain("[Post 1](https://blog.example/blog/p1/)");
    expect(out).toContain("[Post 3](https://blog.example/blog/p3/)");
    expect(out).not.toContain("Post 4");
  });
});

describe("markdownToPlain", () => {
  it("preserves code and generics while flattening links, images, and tables", () => {
    const md = [
      "<!-- generated-from: https://blog.example/blog/hello/ -->",
      "# Heading",
      "",
      "A [link](https://example.com/page) and ![alt text](/cover.png) plus `Array<string>` inline.",
      "",
      "```ts",
      "const list: Array<string> = [];",
      'const raw = "[not a link](https://example.com)";',
      "```",
      "",
      "| Name | Value |",
      "| --- | --- |",
      "| one | `two` |",
      "",
      "Generic prose Promise<number> stays.",
      "",
      "**Bold** and _italic_ text.",
    ].join("\n");
    const plain = markdownToPlain(md);
    expect(plain).not.toContain("generated-from");
    expect(plain).not.toContain("# Heading");
    expect(plain).toContain("Heading");
    expect(plain).toContain("link (https://example.com/page)");
    expect(plain).toContain("alt text");
    expect(plain).toContain("Array<string>");
    expect(plain).toContain("const list: Array<string> = [];");
    expect(plain).toContain(`"[not a link](https://example.com)"`);
    expect(plain).not.toContain("```");
    expect(plain).not.toContain("|");
    expect(plain).toContain("Name Value");
    expect(plain).toContain("one two");
    expect(plain).toContain("Promise<number> stays.");
    expect(plain).toContain("Bold and italic text.");
  });

  it("turns a twin page into plain text without the header comment", () => {
    const plain = pageText({ site, entry: entry({}) });
    expect(plain).not.toContain("generated-from");
    expect(plain).toContain("Hello world");
    expect(plain).toContain("Body text");
    expect(plain).toContain("More from Notes");
  });
});

describe("twinEntries", () => {
  it("emits an md and txt twin per declared locale", () => {
    const twins = twinEntries([
      entry({}),
      entry({ slug: "arabic-only", title: "Arabic only", path: "/blog/arabic-only/", locales: ["ar"] }),
    ]);
    expect(twins.map((twin) => [twin.locale, twin.md, twin.txt])).toEqual([
      ["en", "/blog/hello.md", "/blog/hello.txt"],
      ["ar", "/ar/blog/hello.md", "/ar/blog/hello.txt"],
      ["ar", "/ar/blog/arabic-only.md", "/ar/blog/arabic-only.txt"],
    ]);
  });

  it("accepts a site index input with a base locale and matches pageMarkdown canonicals", () => {
    const twins = twinEntries({ entries: [entry({ locales: ["ar", "en"] })], baseLocale: "ar" });
    expect(twins.map((twin) => [twin.locale, twin.path, twin.md])).toEqual([
      ["ar", "/blog/hello/", "/blog/hello.md"],
      ["en", "/en/blog/hello/", "/en/blog/hello.md"],
    ]);
    const generated = twins.map(
      (twin) =>
        pageMarkdown({
          site: { ...site, baseLocale: "ar" },
          entry: { ...twin.entry, path: twin.path },
          locale: twin.locale,
        }).split("\n")[0],
    );
    expect(generated).toEqual([
      "<!-- generated-from: https://blog.example/blog/hello/ -->",
      "<!-- generated-from: https://blog.example/en/blog/hello/ -->",
    ]);
  });
});
