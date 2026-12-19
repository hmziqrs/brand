import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import SidebarHarness from "../../../../test/sidebar-harness.svelte";

const sidebarState = () => document.querySelector('[data-slot="sidebar"]')?.getAttribute("data-state");

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
  window.dispatchEvent(new Event("resize"));
};

test("Should Close Open", async () => {
  const { innerWidth, innerHeight } = window;
  setViewport(1280, 800);
  try {
    render(SidebarHarness);
    const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });

    await fireEvent.click(trigger);
    await waitFor(() => expect(sidebarState()).toBe("collapsed"));

    await fireEvent.click(trigger);
    await waitFor(() => expect(sidebarState()).toBe("expanded"));
  } finally {
    setViewport(innerWidth, innerHeight);
  }
});
