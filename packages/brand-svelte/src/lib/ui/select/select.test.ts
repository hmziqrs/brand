import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SelectHarness from "../../../../test/select-harness.svelte";

test("Should Select Option", async () => {
  await render(SelectHarness);
  const trigger = page.getByTitle("Select", { exact: true });

  await userEvent.click(trigger);
  await userEvent.click(page.getByRole("option", { name: /banana/i }));
  await expect.element(trigger).toHaveTextContent("banana");

  await userEvent.click(trigger);
  await expect.element(page.getByRole("option", { name: /banana/i })).toHaveAttribute("aria-selected", "true");
});
