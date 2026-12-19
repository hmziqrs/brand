import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import DialogHarness from "../../../../test/dialog-harness.svelte";

afterEach(cleanup);

const openDialog = async () => {
  await fireEvent.click(screen.getByRole("button", { name: "Open" }));
  await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
};

test("Should Open Close With Continue", async () => {
  render(DialogHarness);
  await openDialog();

  await fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("Should Open Close With Cancel", async () => {
  render(DialogHarness);
  await openDialog();

  await fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("Should Open Close Cross", async () => {
  render(DialogHarness);
  await openDialog();

  await fireEvent.click(screen.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
