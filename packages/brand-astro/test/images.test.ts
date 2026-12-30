import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { startRenderer, type Renderer } from "./render.ts";

let renderer: Renderer | null = null;

beforeAll(async () => {
  renderer = await startRenderer();
}, 30_000);
afterAll(async () => {
  await renderer?.close();
});

async function images(path: string, props: Record<string, unknown>): Promise<string[]> {
  if (!renderer) throw new Error("the render server did not start");
  return (await renderer.render(path, { props })).match(/<img\b[^>]*>/g) ?? [];
}

const picture = { src: "/a.webp", alt: "A", width: 960, height: 600 };
const loadingOf = (tags: string[]) => tags.map((tag) => /loading="(\w+)"/.exec(tag)?.[1]);

describe("ThemedImage", () => {
  it("loads only the default theme's file eagerly", async () => {
    const tags = await images("components/themed-image.astro", { image: picture, dark: "/b.webp", loading: "eager" });
    expect(loadingOf(tags)).toEqual(["lazy", "eager"]);
  }, 30_000);

  it("keeps a single picture eager", async () => {
    const tags = await images("components/themed-image.astro", { image: picture, loading: "eager" });
    expect(loadingOf(tags)).toEqual(["eager"]);
  });
});

describe("post covers", () => {
  const imported = { src: "/_astro/cover.png", width: 2000, height: 1000, format: "png" };

  it("resizes an imported cover to several widths", async () => {
    const [tag] = await images("blocks/content/post-list.astro", {
      variant: "pictures",
      posts: [
        { title: "A", date: "2026-01-02", href: "/a/", cover: { src: imported.src, alt: "A", source: imported } },
      ],
    });
    expect(tag).toMatch(/srcset="[^"]* 480w,[^"]* 768w,[^"]* 1200w,[^"]* 1600w,[^"]* 2000w"/);
    expect(tag).toContain('sizes="(min-width: 82rem) 26rem, (min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw"');
  }, 30_000);

  it("writes the srcset a public cover brings, and no sizes without one", async () => {
    const [own] = await images("blocks/content/post-header.astro", {
      title: "A",
      date: "2026-01-02",
      author: false,
      cover: { ...picture, srcset: "/a-480.webp 480w, /a.webp 960w" },
    });
    expect(own).toContain('srcset="/a-480.webp 480w, /a.webp 960w"');
    expect(own).toContain('sizes="100vw"');
    const [plain] = await images("blocks/content/post-header.astro", {
      title: "A",
      date: "2026-01-02",
      author: false,
      cover: picture,
    });
    expect(plain).not.toMatch(/\s(?:srcset|sizes)=/);
  }, 30_000);
});

describe("PictureCard", () => {
  it("passes sizes and srcset to its picture", async () => {
    const [tag] = await images("components/picture-card.astro", {
      title: "A",
      image: picture,
      sizes: "(min-width: 40rem) 20rem, 100vw",
      srcset: "/a-480.webp 480w, /a.webp 960w",
    });
    expect(tag).toContain('sizes="(min-width: 40rem) 20rem, 100vw"');
    expect(tag).toContain('srcset="/a-480.webp 480w, /a.webp 960w"');
  });
});
