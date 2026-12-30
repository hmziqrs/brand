import { afterAll, afterEach, beforeAll, describe, expect, it } from "bun:test";
import { Window } from "happy-dom";
import { startRenderer, type Renderer } from "./render.ts";

let renderer: Renderer;
const window = new Window();

beforeAll(async () => {
  renderer = await startRenderer();
});
afterAll(() => renderer.close());

const speak = (locale: string) => renderer.render("../test/fixtures/set-locale.astro", { props: { locale } });

async function dom(path: string, props: Record<string, unknown>, locals: object = {}): Promise<Document> {
  const html = await renderer.render(path, { props, locals });
  return new window.DOMParser().parseFromString(html, "text/html") as unknown as Document;
}

const releases = [{ v: "1.0.0", date: "2026-01-02", groups: [["Added", ["Run `bun add`"]]] }];

describe("pieces in another locale", () => {
  afterEach(() => speak("en"));

  it("translates the footer credit and keeps the kit's name in it", async () => {
    const credit = async (locals: object) =>
      (await dom("components/footer-bottom.astro", {}, locals)).querySelector("[data-slot='site-credit']");
    const link = await credit({ locale: "ar" });
    expect(link?.textContent).toBe("مبني باستخدام hmziq brand kit");
    expect(link?.getAttribute("dir")).toBe("auto");
    expect((await credit({}))?.textContent).toBe("Built with the hmziq brand kit");
  });

  it("needs no Paraglide project for the footer bottom line", async () => {
    const source = await Bun.file(new URL("../src/components/footer-bottom.astro", import.meta.url)).text();
    expect(source).not.toContain("$paraglide");
  });

  it("translates the change kinds wherever a release names them", async () => {
    await speak("ar");
    const filters = await dom("blocks/content/release-filters.astro", { releases });
    expect(filters.querySelector("[data-slot='release-filters']")?.textContent).toContain("إضافات");
    const head = await dom("blocks/content/release-head.astro", { release: releases[0] });
    expect(head.querySelector("[data-head-kind='Added']")?.textContent?.trim()).toBe("إضافات 1");
    const notes = await dom("blocks/content/release-notes.astro", { release: releases[0] });
    expect(notes.querySelector("[data-group='Added'] [data-group-toggle]")?.textContent).toContain("إضافات");
  });

  it("points the 404 links at the active locale once", async () => {
    const data = {
      status: "404",
      host: "example.com",
      title: "Gone",
      home: { label: "Home", href: "/" },
      docs: { label: "Docs", href: "/ar/docs/" },
      hint: "",
      next: {
        title: "Next",
        command: "",
        line: "",
        pages: [
          { title: "Rules", dek: "", meta: "", href: "/rules/" },
          { title: "Away", dek: "", meta: "", href: "https://other.test/page" },
        ],
      },
    };
    const page = await dom("blocks/content/not-found-page.astro", { data, art: false }, { locale: "ar" });
    const hrefs = [...page.querySelectorAll("a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/ar");
    expect(hrefs).toContain("/ar/docs/");
    expect(hrefs).toContain("/ar/rules/");
    expect(hrefs).toContain("https://other.test/page");
    expect(hrefs.filter((href) => href === "/" || href?.startsWith("/ar/ar"))).toEqual([]);
  });
});

describe("head and inline code", () => {
  const hreflangs = async (locales: string[]) => {
    const head = await renderer.render("components/localized-head.astro", { props: { path: "/about/", locales } });
    return { alternates: head.match(/hreflang=/g)?.length ?? 0, canonical: head.includes('rel="canonical"') };
  };

  it("emits hreflang only when there are two locales or more", async () => {
    expect(await hreflangs(["en"])).toEqual({ alternates: 0, canonical: true });
    expect(await hreflangs(["en", "ar"])).toEqual({ alternates: 3, canonical: true });
  });

  it("keeps inline code left to right", async () => {
    const page = await dom("blocks/content/rich-text.astro", { text: "Run `bun add`" });
    expect(page.querySelector("code")?.getAttribute("dir")).toBe("ltr");
  });
});
