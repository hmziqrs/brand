import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import AlertDialogHarness from "../../../../test/alert-dialog-harness.svelte";

test("when alert dialog trigger is pressed, should open the dialog and be able to close it", async () => {
  await render(AlertDialogHarness);

  await userEvent.click(page.getByRole("button", { name: "Close without saving", exact: true }));
  await expect.element(page.getByRole("alertdialog")).toBeInTheDocument();

  await userEvent.click(page.getByRole("button", { name: "Keep editing", exact: true }));
  await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
});
