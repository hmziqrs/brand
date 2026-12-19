import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import ContextMenuHarness from "../../../../test/context-menu-harness.svelte";

const trigger = () => screen.getByText("Right click here");
const menuItems = () => screen.queryAllByRole("menuitem").length;

test("when the trigger area is context-clicked, the menu appears and can be interacted with", async () => {
  render(ContextMenuHarness);

  await fireEvent.contextMenu(trigger());
  await waitFor(() => expect(menuItems()).toBe(4));

  await fireEvent.click(screen.getByRole("menuitem", { name: "Profile" }));
  await waitFor(() => expect(menuItems()).toBe(0));
});
