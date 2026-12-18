import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import CheckboxHarness from "../../../../test/checkbox-harness.svelte";

const terms = () => page.getByRole("checkbox", { name: "Accept terms and conditions" });

test("when the checkbox is clicked, should toggle between checked and not checked", async () => {
  await render(CheckboxHarness);

  await userEvent.click(terms());
  await expect.element(terms()).toBeChecked();

  await userEvent.click(terms());
  await expect.element(terms()).not.toBeChecked();

  await userEvent.click(terms());
  await expect.element(terms()).toBeChecked();
});
