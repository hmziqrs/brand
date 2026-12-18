import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import PopoverHarness from "../../../../test/popover-harness.svelte";

test("Should Open Close", async () => {
  await render(PopoverHarness);

  const trigger = page.getByRole("button", { name: "Share", exact: true });
  const content = page.getByText("Share this page");

  await userEvent.click(trigger);
  await expect.element(content).toBeInTheDocument();

  await userEvent.click(trigger);
  await expect.element(content).not.toBeInTheDocument();
});
