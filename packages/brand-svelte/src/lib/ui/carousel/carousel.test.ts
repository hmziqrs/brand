import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import CarouselHarness from "../../../../test/carousel-harness.svelte";

const nextButton = () => screen.getByRole("button", { name: /next/i });
const previousButton = () => screen.getByRole("button", { name: /previous/i });

test("when rendered, displays slides and navigation controls", async () => {
  render(CarouselHarness);

  await waitFor(() => expect(document.querySelectorAll('[data-slot="carousel-item"]').length).toBe(5));
  expect(document.querySelector('[data-slot="carousel-content"]')).toBeTruthy();
  expect(nextButton()).toBeTruthy();
  expect(previousButton()).toBeTruthy();

  await fireEvent.click(nextButton());
  await fireEvent.click(previousButton());
});
