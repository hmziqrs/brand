import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/svelte";
import DocsSidebar from "./docs-sidebar.svelte";

afterEach(cleanup);

describe("DocsSidebar", () => {
  test("opens the docs index in the same tab, and only a link without a slug in a new one", () => {
    render(DocsSidebar, {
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
    });
    const index = screen.getByRole("link", { name: "Overview" });
    expect(index.getAttribute("href")).toBe("/docs/");
    expect(index.hasAttribute("target")).toBe(false);
    expect(index.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /Source/ }).getAttribute("target")).toBe("_blank");
  });
});
