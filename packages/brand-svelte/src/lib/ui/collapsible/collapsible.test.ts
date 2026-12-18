import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import CollapsibleHarness from "../../../../test/collapsible-harness.svelte";

const trigger = () => page.getByRole("button", { name: "Can I use this in my project?" });
const content = () => page.getByText("Yes. Free to use for personal and commercial projects. No attribution required.");

test("when collapsable trigger is clicked, should show content", async () => {
  await render(CollapsibleHarness);

  await userEvent.click(trigger());
  await expect.element(content()).toBeVisible();

  await userEvent.click(trigger());
  await expect.element(content()).not.toBeVisible();
});
