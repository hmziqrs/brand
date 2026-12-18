import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SwitchHarness from "../../../../test/switch-harness.svelte";

test("when clicking the switch, should toggle it on and off", async () => {
  await render(SwitchHarness);
  const toggle = page.getByRole("switch");

  await userEvent.click(toggle);
  await expect.element(toggle).toHaveAttribute("aria-checked", "true");

  await userEvent.click(toggle);
  await expect.element(toggle).toHaveAttribute("aria-checked", "false");
});
