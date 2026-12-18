import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import MenubarHarness from "../../../../test/menubar-harness.svelte";

const menuItemCount = () => page.getByRole("menuitem").elements().length;

test("when clicking an item, should close the menubar", async () => {
  await render(MenubarHarness);

  await userEvent.click(page.getByRole("menuitem", { name: "File", exact: true }));
  await expect.element(page.getByRole("menu")).toBeInTheDocument();
  await expect.poll(menuItemCount).toBe(5);

  await userEvent.click(page.getByRole("menuitem", { name: /New Tab/ }));
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
});
