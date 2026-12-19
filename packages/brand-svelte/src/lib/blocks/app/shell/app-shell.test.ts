import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import AppShellHarness from "../../../../../test/app-shell-harness.svelte";

afterEach(cleanup);

function matchesWidth(query: string, width: number) {
  const max = query.match(/max-width:\s*(\d+)px/);
  if (max) return width <= Number(max[1]);
  const min = query.match(/min-width:\s*(\d+)px/);
  if (min) return width >= Number(min[1]);
  return false;
}

async function withPhoneViewport(run: () => Promise<void>) {
  const { innerWidth, innerHeight } = window;
  const matchMedia = window.matchMedia.bind(window);
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 360 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 740 });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: matchesWidth(query, 360),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
  window.dispatchEvent(new Event("resize"));
  try {
    await run();
  } finally {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: innerWidth });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: innerHeight });
    Object.defineProperty(window, "matchMedia", { configurable: true, value: matchMedia });
    window.dispatchEvent(new Event("resize"));
  }
}

test("Mobile, sheet open", async () => {
  await withPhoneViewport(async () => {
    render(AppShellHarness);
    await fireEvent.click(screen.getByRole("button", { name: /open menu/i }));
    expect(within(screen.getByRole("dialog")).getByRole("link", { name: "Members" })).toBeTruthy();
  });
});
