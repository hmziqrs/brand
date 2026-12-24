import { afterEach, describe, expect, test } from "bun:test";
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
