import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import HoverCardHarness from "../../../../test/hover-card-harness.svelte";

const CONTENT = "The React Framework - created and maintained by @vercel.";

test("when hovering over trigger, should show hover card content", async () => {
  await render(HoverCardHarness);
  const trigger = page.getByText("Hover", { exact: true });

  await userEvent.hover(trigger);
  await expect.element(page.getByText(CONTENT)).toBeInTheDocument();

  await userEvent.unhover(trigger);
  await expect.poll(() => page.getByText(CONTENT).query()).toBeNull();
});
