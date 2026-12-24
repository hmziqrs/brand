import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import NavBar from "./nav-bar.svelte";

afterEach(cleanup);

const links = [
  {
    label: "Products",
    children: [
      { label: "Tunnel", href: "/tunnel/" },
      { label: "Relay", href: "/relay/" },
    ],
  },
  { label: "Company", children: [{ label: "About", href: "/about/" }] },
];

describe("NavBar dropdowns", () => {
  test("mark the menu that holds the current page and the page itself", async () => {
    render(NavBar, { links, currentPath: "/relay/" });
    const products = screen.getByRole("button", { name: "Products" });
    expect(products.hasAttribute("data-current")).toBe(true);
    expect(screen.getByRole("button", { name: "Company" }).hasAttribute("data-current")).toBe(false);

    await fireEvent.click(products);
    const menu = await waitFor(() => {
      const content = document.querySelector<HTMLElement>("[data-slot='navigation-menu-content']");
      if (!content) throw new Error("the menu did not open");
      return content;
    });
    expect(within(menu).getByRole("link", { name: "Relay" }).getAttribute("aria-current")).toBe("page");
    expect(within(menu).getByRole("link", { name: "Tunnel" }).hasAttribute("aria-current")).toBe(false);
  });
});

describe("NavBar phone menu", () => {
  async function pressEscapeFrom(selector: string): Promise<HTMLElement> {
    const rects = spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    render(NavBar, { links: [{ label: "Blog", href: "/blog/" }] });
    const phone = document.querySelector<HTMLDetailsElement>("[data-nav-bar-phone]");
    const start = document.querySelector<HTMLElement>(selector);
    if (!phone || !start) throw new Error("the phone menu is missing");
    phone.open = true;
    await fireEvent(phone, new Event("toggle"));
    start.focus();
    await fireEvent.keyDown(start, { key: "Escape" });
    await waitFor(() => expect(phone.open).toBe(false));
    rects.mockRestore();
    return start;
  }

  test("returns focus to the menu button when Escape closes the menu around it", async () => {
    await pressEscapeFrom("[data-nav-bar-phone] a[href='/blog/']");
    expect(document.activeElement).toBe(document.querySelector("[data-nav-bar-phone] > summary"));
  });

  test("leaves focus where it is when it was outside the menu", async () => {
    const brand = await pressEscapeFrom("[data-nav-aura='brand']");
    expect(document.activeElement).toBe(brand);
  });
});
