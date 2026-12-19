import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/svelte";
import Skeleton from "../../../ui/skeleton/skeleton.svelte";

afterEach(cleanup);

test("Reduced motion", () => {
  render(Skeleton, { shape: "text", lines: 2 });
  render(Skeleton, { shape: "stats", count: 2 });
  render(Skeleton, { shape: "table", rows: 2, columns: ["50%", "25%", "25%"] });

  const pulses = [...document.querySelectorAll<HTMLElement>('[data-slot="skeleton"]')];
  expect(pulses.length).toBeGreaterThan(0);
  for (const el of pulses) {
    expect(el.classList.contains("motion-reduce:animate-none")).toBe(true);
  }
});
