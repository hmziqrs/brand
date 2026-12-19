import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import DropdownMenuHarness from "../../../../test/dropdown-menu-harness.svelte";

test("Should Open Close", async () => {
  render(DropdownMenuHarness);

  await fireEvent.click(screen.getByRole("button", { name: "Open" }));
  expect(await screen.findByRole("menu")).toBeTruthy();
  await waitFor(() => {
    expect(screen.getAllByRole("menuitem").length).toBe(4);
  });

  await fireEvent.click(screen.getByRole("menuitem", { name: "Profile" }));
  await waitFor(() => {
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
