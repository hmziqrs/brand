import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import AlertDialogHarness from "../../../../test/alert-dialog-harness.svelte";

test("when alert dialog trigger is pressed, should open the dialog and be able to close it", async () => {
  render(AlertDialogHarness);

  await fireEvent.click(screen.getByRole("button", { name: "Close without saving" }));
  await waitFor(() => expect(screen.getByRole("alertdialog")).toBeTruthy());

  await fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});
