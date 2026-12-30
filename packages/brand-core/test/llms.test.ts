import { describe, expect, it } from "bun:test";
import { llmsFullText, llmsSectionsFromIndex, llmsText } from "../src/llms";
import type { SiteEntry } from "../src/site-index";

const entry = (overrides: Partial<SiteEntry>): SiteEntry => ({
  slug: "hello",
  kind: "post",
  title: "Hello",
  description: "First post",
  path: "/blog/hello/",
  locales: ["en", "ar"],
  body: "Hello body",
  date: "2026-01-02",
  ...overrides,
});

describe("llmsText", () => {
  it("formats the name, tagline, and sections", () => {
    const out = llmsText({
      name: "Notes",
      tagline: "Writing by hmziq",
      url: "https://blog.example",
      sections: [
        { title: "Blog", links: [{ title: "Hello", path: "/blog/hello/", description: "First post" }] },
        { title: "Empty", links: [] },
      ],
    });
    expect(out).toContain("# Notes\n");
    expect(out).toContain("> Writing by hmziq");
    expect(out).toContain("## Blog");
    expect(out).toContain("- [Hello](https://blog.example/blog/hello/): First post");
    expect(out).not.toContain("## Empty");
    expect(out.endsWith("\n")).toBe(true);
  });

  it("uses the description as the summary when there is no tagline", () => {
    const out = llmsText({ name: "Notes", description: "All the notes." });
    expect(out).toContain("> All the notes.");
  });
});

describe("llmsSectionsFromIndex", () => {
  const index = [
    entry({ slug: "install", kind: "docs", title: "Install", path: "/docs/install/", order: 2, date: undefined }),
    entry({ slug: "intro", kind: "docs", title: "Intro", path: "/docs/intro/", order: 1, date: undefined }),
    entry({ slug: "old", title: "Old", path: "/blog/old/", date: "2025-01-01" }),
    entry({ slug: "new", title: "New", path: "/blog/new/", date: "2026-03-01" }),
    entry({ slug: "about", kind: "page", title: "About", path: "/about/", order: 1, date: undefined }),
  ];

  it("orders documentation by order and the blog by date", () => {
    const sections = llmsSectionsFromIndex(index);
    expect(sections.map((section) => section.title)).toEqual(["Documentation", "Blog", "Pages", "Markdown twins"]);
    expect(sections[0]?.links?.map((link) => link.title)).toEqual(["Intro", "Install"]);
    expect(sections[1]?.links?.map((link) => link.title)).toEqual(["New", "Old"]);
    expect(sections[2]?.links?.map((link) => link.title)).toEqual(["About"]);
    expect(sections[3]?.note).toContain(".md");
    expect(sections[3]?.note).not.toMatch(/every page/i);
  });

  it("omits empty sections and can drop the twins note", () => {
    const sections = llmsSectionsFromIndex([entry({ slug: "intro", kind: "docs", title: "Intro", path: "/docs/" })], {
      twins: false,
    });
    expect(sections.map((section) => section.title)).toEqual(["Documentation"]);
  });

  it("puts install first in documentation and extra links with the pages", () => {
    const sections = llmsSectionsFromIndex(index, {
      install: { title: "Get started", url: "https://blog.example/docs/start/" },
      links: [{ title: "Home", url: "https://blog.example/" }],
    });
    expect(sections[0]?.links?.[0]?.title).toBe("Get started");
    expect(sections[2]?.links?.at(-1)?.title).toBe("Home");
  });

  it("filters entries and localizes titles and paths when a locale is requested", () => {
    const localized = [
      entry({
        slug: "hello",
        kind: "docs",
        title: "Hello",
        titles: { ar: "مرحبا" },
        path: "/docs/hello/",
        locales: ["en", "ar"],
      }),
      entry({
        slug: "en-only",
        kind: "docs",
        title: "English only",
        path: "/docs/en-only/",
        locales: ["en"],
      }),
    ];
    const sections = llmsSectionsFromIndex({ entries: localized, baseLocale: "en" }, { locale: "ar", twins: false });
    expect(sections[0]?.links).toEqual([{ title: "مرحبا", path: "/ar/docs/hello/", description: "First post" }]);
  });

  it("honours a non-en baseLocale passed via options and ignores empty or whitespace localized titles", () => {
    const localized = [
      entry({
        slug: "guide",
        kind: "docs",
        title: "Guide",
        titles: { en: "   ", ar: "" },
        path: "/docs/guide/",
        locales: ["fr", "en", "ar"],
      }),
    ];
    const frSections = llmsSectionsFromIndex(localized, { locale: "fr", baseLocale: "fr", twins: false });
    expect(frSections[0]?.links).toEqual([{ title: "Guide", path: "/docs/guide/", description: "First post" }]);
    const enSections = llmsSectionsFromIndex(localized, { locale: "en", baseLocale: "fr", twins: false });
    expect(enSections[0]?.links).toEqual([{ title: "Guide", path: "/en/docs/guide/", description: "First post" }]);
    const arFull = llmsFullText("Notes", localized, { locale: "ar" });
    expect(arFull).toContain("# Guide");
  });
});

describe("llmsFullText", () => {
  it("concatenates localized titles and bodies frontmatter-free with separators", () => {
    const out = llmsFullText(
      { name: "Notes" },
      [
        entry({
          title: "Hello",
          titles: { ar: "مرحبا" },
          body: "---\ntitle: Hello\n---\nEnglish body",
          bodies: { ar: "Arabic body" },
        }),
        entry({ slug: "second", title: "Second", path: "/blog/second/", body: "Second body" }),
      ],
      { locale: "ar" },
    );
    expect(out).toContain("# Notes");
    expect(out).toContain("# مرحبا");
    expect(out).not.toContain("# Hello");
    expect(out).toContain("Arabic body");
    expect(out).not.toContain("title: Hello");
    expect(out).toContain("\n\n---\n\n");
    expect(out).toContain("# Second");
  });

  it("filters entries out of the requested locale", () => {
    const out = llmsFullText("Notes", [entry({ locales: ["en"] })], { locale: "ar" });
    expect(out).toBe("# Notes\n");
  });
});
