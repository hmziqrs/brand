import { defineSite } from "@hmziqrs/brand-core/site";
import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, test } from "bun:test";
import { brandSite, setBrandSite } from "$brand/site.js";
import PictureCard from "./picture-card.svelte";
import ThemedImage from "./themed-image.svelte";

const initial = brandSite();

afterEach(() => {
  cleanup();
  setBrandSite(initial);
});

const picture = { src: "/a.webp", alt: "A", width: 960, height: 600 };

function loadingFor(theme: "dark" | "light" | "system", dark: string | undefined) {
  setBrandSite(defineSite({ id: "site", url: "https://example.com", theme: { default: theme } }));
  const { container } = render(ThemedImage, { image: picture, dark, loading: "eager" });
  return [...container.querySelectorAll("img")].map((img) => img.getAttribute("loading"));
}

describe("ThemedImage", () => {
  test("loads only the default theme's file eagerly", () => {
    expect(loadingFor("dark", "/b.webp")).toEqual(["lazy", "eager"]);
    cleanup();
    expect(loadingFor("light", "/b.webp")).toEqual(["eager", "lazy"]);
  });

  test("keeps both eager when the visitor's system picks the theme", () => {
    expect(loadingFor("system", "/b.webp")).toEqual(["eager", "eager"]);
  });

  test("keeps a single picture eager", () => {
    expect(loadingFor("dark", undefined)).toEqual(["eager"]);
  });
});

describe("cover srcset", () => {
  const srcset = "/a-480.webp 480w, /a.webp 960w";

  const own = { image: { ...picture, srcset }, sizes: "100vw" };
  const imgIn = (container: HTMLElement) => {
    const img = container.querySelector("img");
    return [img?.getAttribute("srcset"), img?.getAttribute("sizes")];
  };

  test("comes from the picture itself, with sizes only when there is one", () => {
    expect(imgIn(render(ThemedImage, own).container)).toEqual([srcset, "100vw"]);
    cleanup();
    expect(imgIn(render(PictureCard, { title: "A", ...own }).container)).toEqual([srcset, "100vw"]);
    cleanup();
    const plain = render(ThemedImage, { image: picture, sizes: "100vw" }).container.querySelector("img");
    expect(plain?.hasAttribute("sizes")).toBe(false);
  });
});

describe("PictureCard", () => {
  test("passes sizes and srcset to its picture", () => {
    const sizes = "(min-width: 40rem) 20rem, 100vw";
    const srcset = "/a-480.webp 480w, /a.webp 960w";
    const { container } = render(PictureCard, { title: "A", image: picture, sizes, srcset });
    const img = container.querySelector("img");
    expect(img?.getAttribute("sizes")).toBe(sizes);
    expect(img?.getAttribute("srcset")).toBe(srcset);
    expect(container.querySelector("a")?.hasAttribute("srcset")).toBe(false);
  });
});
