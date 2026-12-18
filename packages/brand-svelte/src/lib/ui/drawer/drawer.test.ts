import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import DrawerHarness from "../../../../test/drawer-harness.svelte";

const openDrawer = async () => {
  await userEvent.click(page.getByRole("button", { name: "Open", exact: true }));
  await expect.element(page.getByRole("dialog")).toBeInTheDocument();
};

test("when clicking Submit button, should close the drawer", async () => {
  await render(DrawerHarness);
  await openDrawer();

  await userEvent.click(page.getByRole("button", { name: "Submit", exact: true }));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("when clicking Cancel button, should close the drawer", async () => {
  await render(DrawerHarness);
  await openDrawer();

  await userEvent.click(page.getByRole("button", { name: "Cancel", exact: true }));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});
