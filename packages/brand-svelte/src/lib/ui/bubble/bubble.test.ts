import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import BubbleHarness from "../../../../test/bubble-harness.svelte";

test("ButtonInteraction", async () => {
  await render(BubbleHarness, { scene: "button" });

  const button = page.getByRole("button", { name: "I need help with my subscription", exact: true });
  await userEvent.click(button);

  await expect.element(button).toHaveFocus();
});

test("CollapsibleExpanded", async () => {
  await render(BubbleHarness, { scene: "collapsible" });

  await userEvent.click(page.getByRole("button", { name: "Show more", exact: true }));

  await expect.element(page.getByText("The hidden implementation detail is now visible.")).toBeInTheDocument();
});

test("AccessibleReactions", async () => {
  await render(BubbleHarness, { scene: "reactions" });

  await expect.element(page.getByRole("button", { name: "Approve", exact: true })).toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Thumbs up", exact: true })).toBeInTheDocument();
});
