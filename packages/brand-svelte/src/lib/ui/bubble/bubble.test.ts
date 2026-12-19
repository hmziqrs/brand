import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import BubbleHarness from "../../../../test/bubble-harness.svelte";

afterEach(cleanup);

test("ButtonInteraction", async () => {
  render(BubbleHarness, { scene: "button" });

  const button = screen.getByRole("button", { name: "I need help with my subscription" });
  button.focus();
  await fireEvent.click(button);

  expect(document.activeElement).toBe(button);
});

test("CollapsibleExpanded", async () => {
  render(BubbleHarness, { scene: "collapsible" });

  await fireEvent.click(screen.getByRole("button", { name: "Show more" }));

  expect(screen.getByText("The hidden implementation detail is now visible.")).toBeTruthy();
});

test("AccessibleReactions", () => {
  render(BubbleHarness, { scene: "reactions" });

  expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Thumbs up" })).toBeTruthy();
});
