import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/svelte";
import type { DocsSiteData } from "@hmziqrs/brand-core/docs-reference";
import DocsReference from "./docs-reference.svelte";

const page = (slug: string, title: string, headings: string[]) => ({
  slug,
  translationKey: slug,
  locale: "en",
  title,
  groupPath: [],
  blocks: headings.map((text) => ({ kind: "h2" as const, id: text.toLowerCase(), text })),
});

const site: DocsSiteData = {
  product: "Example",
  base: "https://example.com",
  github: "https://github.com/example/example",
  locale: "en",
  locales: ["en"],
  start: "welcome",
  order: ["welcome", "install", "license"],
  menu: [
    {
      group: null,
      pages: [
        { title: "Welcome", slug: "welcome" },
        { title: "Install", slug: "install" },
        { title: "License", slug: "license" },
      ],
    },
  ],
  pages: {
    welcome: page("welcome", "Welcome", ["Overview"]),
    install: page("install", "Install", ["Steps", "Verify"]),
    license: page("license", "License", []),
  },
};

const isHidden = (el: Element) => el.closest("[hidden], [data-docs-page-body].hidden") !== null;
let rects: ReturnType<typeof spyOn>;

beforeEach(() => {
  rects = spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
    return (isHidden(this) ? [] : [{}]) as unknown as DOMRectList;
  });
});

afterEach(() => {
  cleanup();
  rects.mockRestore();
});

const contents = (holder: string) =>
  [...document.querySelectorAll<HTMLAnchorElement>(`${holder} [data-rail-driver='scrollspy'] a`)]
    .filter((link) => !isHidden(link))
    .map((link) => link.textContent?.trim());

async function open(slug: string) {
  const link = document.querySelector<HTMLAnchorElement>(`[data-docs-key="${slug}"]`);
  if (!link) throw new Error(`no menu link for ${slug}`);
  await fireEvent.click(link);
}

describe("DocsReference", () => {
  test("lists the headings of the page that was opened, beside it and above it", async () => {
    render(DocsReference, { site });
    await waitFor(() => expect(contents("[data-docs-page-rail='welcome']")).toEqual(["Overview"]));
    expect(contents("details")).toEqual(["Overview"]);

    await open("install");
    await waitFor(() => expect(contents("[data-docs-page-rail='install']")).toEqual(["Steps", "Verify"]));
    expect(contents("details")).toEqual(["Steps", "Verify"]);
  });

  test("drops the contents menu on a page without headings", async () => {
    render(DocsReference, { site });
    await open("license");
    expect(document.querySelector("[data-slot='reading-shell-main'] > details")).toBeNull();
  });
});
