import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import SheetHarness from "../../../../test/sheet-harness.svelte";

afterEach(cleanup);

const openSheet = async () => {
  await fireEvent.click(screen.getByRole("button", { name: "Open" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeNull());
};

test("Should Open Close With Submit", async () => {
  render(SheetHarness);
  await openSheet();

  await fireEvent.click(screen.getByRole("button", { name: "Submit" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("Should Open Close With Cancel", async () => {
  render(SheetHarness);
  await openSheet();

  await fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("Should Open Close With Close", async () => {
  render(SheetHarness);
  await openSheet();

  await fireEvent.click(screen.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
