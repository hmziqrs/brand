import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import MarkerHarness from "../../../../test/marker-harness.svelte";

test("Button Interaction", async () => {
  await render(MarkerHarness, { scenario: "button" });
  const button = page.getByRole("button", { name: /mark as resolved/i });

  await userEvent.click(button);

  await expect.element(button).toHaveFocus();
});

test("Status Announced", async () => {
  await render(MarkerHarness, { scenario: "status" });

  await expect.element(page.getByRole("status")).toHaveTextContent("Reading project files");
});
