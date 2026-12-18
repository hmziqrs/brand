import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import RadioGroupHarness from "../../../../test/radio-group-harness.svelte";

const radio = (index: number) => page.getByRole("radio").nth(index);

test("Should Toggle Radio", async () => {
  await render(RadioGroupHarness);
  await expect.poll(() => page.getByRole("radio").elements().length).toBe(3);

  await userEvent.click(radio(0));
  await expect.element(radio(0)).toHaveAttribute("aria-checked", "true");
  await expect.element(radio(1)).not.toHaveAttribute("aria-checked", "true");

  await userEvent.click(radio(1));
  await expect.element(radio(1)).toHaveAttribute("aria-checked", "true");
  await expect.element(radio(0)).not.toHaveAttribute("aria-checked", "true");
});
