import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import DrawerHarness from "../../../../test/drawer-harness.svelte";

afterEach(cleanup);

const openDrawer = async () => {
  await fireEvent.click(screen.getByRole("button", { name: "Open" }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
};

test("when clicking Submit button, should close the drawer", async () => {
  render(DrawerHarness);
  await openDrawer();

  await fireEvent.click(screen.getByRole("button", { name: "Submit" }));
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

test("when clicking Cancel button, should close the drawer", async () => {
  render(DrawerHarness);
  await openDrawer();

  await fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
