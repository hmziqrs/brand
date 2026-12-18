import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import TooltipHarness from "../../../../test/tooltip-harness.svelte";

test("Should Show On Hover", async () => {
  await render(TooltipHarness);
  const trigger = page.getByRole("button", { name: "Add", exact: true });
  const content = page.getByText("Add to library", { exact: true });

  await userEvent.hover(trigger);
  await expect.element(content).toBeInTheDocument();

  await userEvent.unhover(trigger);
  await expect.poll(() => content.query()).toBeNull();
});
