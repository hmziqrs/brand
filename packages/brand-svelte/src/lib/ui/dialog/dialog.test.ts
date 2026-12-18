import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import DialogHarness from "../../../../test/dialog-harness.svelte";

const openDialog = async () => {
  await userEvent.click(page.getByRole("button", { name: "Open", exact: true }));
  await expect.element(page.getByRole("dialog")).toBeInTheDocument();
};

test("Should Open Close With Continue", async () => {
  await render(DialogHarness);
  await openDialog();

  await userEvent.click(page.getByRole("button", { name: "Continue", exact: true }));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("Should Open Close With Cancel", async () => {
  await render(DialogHarness);
  await openDialog();

  await userEvent.click(page.getByRole("button", { name: "Cancel", exact: true }));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("Should Open Close Cross", async () => {
  await render(DialogHarness);
  await openDialog();

  await userEvent.click(page.getByRole("button", { name: "Close", exact: true }));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});
