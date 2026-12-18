import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import DropdownMenuHarness from "../../../../test/dropdown-menu-harness.svelte";

test("Should Open Close", async () => {
  await render(DropdownMenuHarness);

  await userEvent.click(page.getByRole("button", { name: "Open", exact: true }));
  await expect.element(page.getByRole("menu")).toBeInTheDocument();
  await expect.poll(() => page.getByRole("menuitem").elements().length).toBe(4);

  await userEvent.click(page.getByRole("menuitem", { name: "Profile", exact: true }));
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
});
