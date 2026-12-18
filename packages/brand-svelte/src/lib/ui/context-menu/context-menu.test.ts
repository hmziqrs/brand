import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import ContextMenuHarness from "../../../../test/context-menu-harness.svelte";

const trigger = () => page.getByText("Right click here");
const menuItems = () => page.getByRole("menuitem").elements().length;

test("when the trigger area is context-clicked, the menu appears and can be interacted with", async () => {
  await render(ContextMenuHarness);

  await userEvent.click(trigger(), { button: "right" });
  await expect.poll(menuItems).toBe(4);

  await userEvent.click(page.getByRole("menuitem", { name: "Profile" }));
  await expect.poll(menuItems).toBe(0);
});
