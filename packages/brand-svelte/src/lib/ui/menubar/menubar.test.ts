import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import MenubarHarness from "../../../../test/menubar-harness.svelte";

const menuItemCount = () => screen.getAllByRole("menuitem").length;

test("when clicking an item, should close the menubar", async () => {
  render(MenubarHarness);

  await fireEvent.pointerDown(screen.getByRole("menuitem", { name: "File" }), { button: 0, ctrlKey: false });
  expect(await screen.findByRole("menu")).toBeTruthy();
  await waitFor(() => {
    expect(menuItemCount()).toBe(5);
  });

  await fireEvent.click(screen.getByRole("menuitem", { name: /New Tab/ }));
  await waitFor(() => {
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
