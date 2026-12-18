import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SidebarHarness from "../../../../test/sidebar-harness.svelte";

const sidebarState = () => document.querySelector('[data-slot="sidebar"]')?.getAttribute("data-state");

test("Should Close Open", async () => {
  const { innerWidth, innerHeight } = window;
  await page.viewport(1280, 800);
  try {
    await render(SidebarHarness);
    const trigger = page.getByRole("button", { name: "Toggle Sidebar" });

    await userEvent.click(trigger);
    await expect.poll(sidebarState).toBe("collapsed");

    await userEvent.click(trigger);
    await expect.poll(sidebarState).toBe("expanded");
  } finally {
    await page.viewport(innerWidth, innerHeight);
  }
});
