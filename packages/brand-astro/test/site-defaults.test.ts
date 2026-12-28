import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { startRenderer, type Renderer, type RenderOptions } from "./render.ts";

let renderer: Renderer | null = null;

beforeAll(async () => {
  renderer = await startRenderer();
});
afterAll(async () => {
  await renderer?.close();
});

function draw(path: string, options: RenderOptions): Promise<string> {
  if (!renderer) throw new Error("the render server did not start");
  return renderer.render(path, options);
}

const page = {
  slug: "intro",
  translationKey: "intro",
  locale: "en",
  title: "Intro page",
  lede: "Start here.",
  groupPath: [],
};
const docs = {
  site: {
    product: "acme",
    base: "/",
    github: "https://github.com/acme/acme",
    locale: "en",
    locales: ["en"],
    start: "intro",
    order: ["intro"],
    menu: [{ group: null, pages: [{ slug: "intro", title: "Intro page" }] }],
    pages: { intro: page },
  },
  page,
};

describe("docs sidebar", () => {
  it("opens the docs index in the same tab, and only a link without a slug in a new one", async () => {
    const html = await draw("blocks/content/docs-sidebar.astro", {
      props: {
        menu: [
          {
            group: null,
            pages: [
              { title: "Overview", slug: "", href: "/docs/" },
              { title: "Source", href: "https://github.com/acme/acme" },
            ],
          },
        ],
        currentSlug: "",
        homeHref: "/docs/",
        hrefForSlug: (slug: string) => (slug ? `/docs/${slug}/` : "/docs/"),
      },
    });
    const links = html.match(/<a\b[^>]*>/g) ?? [];
    expect(links).toHaveLength(2);
    expect(links[0]).toContain('href="/docs/"');
    expect(links[0]).toContain('aria-current="page"');
    expect(links[0]).not.toContain("target=");
    expect(links[1]).toContain('target="_blank"');
  }, 15_000);
});

describe("site defaults", () => {
  it("renders data-sticky in both states, sticky by default", async () => {
    expect(await draw("components/nav-bar.astro", {})).toContain('data-sticky="true"');
    expect(await draw("components/nav-bar.astro", { props: { sticky: false } })).toContain('data-sticky="false"');
  }, 15_000);

  it("lets the header and footer names glint, and other wordmarks stay still", async () => {
    expect(await draw("components/nav-bar.astro", {})).toContain("data-glint=");
    expect(await draw("components/footer-brand.astro", { props: { site: "acme" } })).toContain("data-glint=");
    expect(await draw("components/wordmark.astro", { props: { name: "acme" } })).not.toContain("data-glint");
    const copper = await draw("components/wordmark.astro", { props: { name: "acme", glint: "copper-sweep" } });
    expect(copper).toContain('data-glint="material"');
  }, 15_000);

  it("gives docs the site's nav bar with a filled search when there are nav links", async () => {
    const props = { ...docs, nav: { links: [{ label: "Blog", href: "/blog" }] } };
    const html = await draw("blocks/content/docs-layout.astro", { props });
    expect(html).toContain('data-slot="nav-bar"');
    expect(html).not.toContain('data-slot="docs-header"');
    expect(html).toMatch(/data-items="[^"]*Intro page/);
    expect(html).toContain('data-slot="site-footer"');
  }, 15_000);

  it("keeps the docs header, also with a filled search, when the site has no nav", async () => {
    const html = await draw("blocks/content/docs-layout.astro", { props: docs });
    expect(html).toContain('data-slot="docs-header"');
    expect(html).not.toContain('data-slot="nav-bar"');
    expect(html).toMatch(/data-items="[^"]*Intro page/);
  }, 15_000);
});
