import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import CarouselHarness from "../../../../test/carousel-harness.svelte";

const nextButton = () => page.getByRole("button", { name: /next/i });
const previousButton = () => page.getByRole("button", { name: /previous/i });

const slideOffset = (index: number) => {
  const viewport = document.querySelector('[data-slot="carousel-content"]');
  const slide = document.querySelectorAll('[data-slot="carousel-item"]')[index];
  if (!viewport || !slide) return Number.NaN;
  return Math.round(slide.getBoundingClientRect().left - viewport.getBoundingClientRect().left);
};

test("when clicking next/previous buttons, should navigate through slides", async () => {
  await render(CarouselHarness);

  await expect.poll(() => document.querySelectorAll('[data-slot="carousel-item"]').length).toBe(5);
  const start = slideOffset(0);

  for (let i = 0; i < 4; i++) {
    await userEvent.click(nextButton());
    await expect.poll(() => slideOffset(i + 1), { timeout: 5000 }).toBe(start);
  }
  await expect.element(nextButton()).toBeDisabled();
  await expect.element(previousButton()).toBeEnabled();

  for (let i = 0; i < 4; i++) {
    await userEvent.click(previousButton());
    await expect.poll(() => slideOffset(3 - i), { timeout: 5000 }).toBe(start);
  }
  await expect.element(previousButton()).toBeDisabled();
  await expect.element(nextButton()).toBeEnabled();
});
