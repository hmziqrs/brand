import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import FormActionHarness from "../../../../test/form-action-harness.svelte";

const settle = () => new Promise((resolve) => setTimeout(resolve, 90));

const submitUsername = async (text: string) => {
  await userEvent.fill(page.getByLabelText("Username", { exact: true }), text);
  await userEvent.click(page.getByRole("button", { name: "Submit", exact: true }));
};

test("Server Action Accepts A Valid Username", async () => {
  await render(FormActionHarness);
  await submitUsername("mockuser");
  await settle();

  await expect.element(page.getByText(/username must be at least 6 characters/i)).not.toBeInTheDocument();
});

test("Server Action Rejects A Short Username", async () => {
  await render(FormActionHarness);
  await submitUsername("fail");

  await expect.element(page.getByText("Username must be at least 6 characters.", { exact: true })).toBeInTheDocument();
  await expect
    .poll(() => document.querySelector('[data-slot="field-error"]')?.textContent ?? "")
    .toContain("Username must be at least 6 characters.");
});
