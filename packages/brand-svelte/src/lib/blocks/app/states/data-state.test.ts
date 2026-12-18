import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Skeleton from "../../../ui/skeleton/skeleton.svelte";

test("Reduced motion", async () => {
  await render(Skeleton, { shape: "text", lines: 2 });
  await render(Skeleton, { shape: "stats", count: 2 });
  await render(Skeleton, { shape: "table", rows: 2, columns: ["50%", "25%", "25%"] });

  const pulses = [...document.querySelectorAll<HTMLElement>('[data-slot="skeleton"]')];
  expect(pulses.length).toBeGreaterThan(0);
  for (const el of pulses) {
    await expect.element(page.elementLocator(el)).toHaveClass("motion-reduce:animate-none");
  }
});
