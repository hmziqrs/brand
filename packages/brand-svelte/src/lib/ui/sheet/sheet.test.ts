import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SheetHarness from "../../../../test/sheet-harness.svelte";

const dialog = () => page.getByRole("dialog");

const openSheet = async () => {
  await userEvent.click(page.getByRole("button", { name: "Open", exact: true }));
  await expect.element(dialog()).toBeInTheDocument();
};

test("Should Open Close With Submit", async () => {
  await render(SheetHarness);
  await openSheet();

  await userEvent.click(page.getByRole("button", { name: "Submit", exact: true }));
  await expect.element(dialog()).not.toBeInTheDocument();
});

test("Should Open Close With Cancel", async () => {
  await render(SheetHarness);
  await openSheet();

  await userEvent.click(page.getByRole("button", { name: "Cancel", exact: true }));
  await expect.element(dialog()).not.toBeInTheDocument();
});

test("Should Open Close With Close", async () => {
  await render(SheetHarness);
  await openSheet();

  await userEvent.click(page.getByRole("button", { name: "Close", exact: true }));
  await expect.element(dialog()).not.toBeInTheDocument();
});
