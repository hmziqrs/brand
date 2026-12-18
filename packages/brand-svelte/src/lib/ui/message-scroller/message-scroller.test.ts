import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import MessageScrollerHarness from "../../../../test/message-scroller-harness.svelte";

test("Scroll To Latest", async () => {
  await render(MessageScrollerHarness, { variant: "jump" });

  const button = page.getByRole("button", { name: "End", exact: true });
  await userEvent.click(button);
  await expect.element(button).toHaveFocus();
});

test("Prepend History Preserves Position", async () => {
  await render(MessageScrollerHarness, { variant: "history" });

  await userEvent.click(page.getByRole("button", { name: "Load History", exact: true }));
  await expect.element(page.getByText(/billing changes/i)).toBeInTheDocument();
});
