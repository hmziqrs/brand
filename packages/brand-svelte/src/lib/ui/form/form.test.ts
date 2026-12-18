import type {} from "@vitest/browser/matchers";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import FormFieldHarness from "../../../../test/form-field-harness.svelte";

const SHORT_MESSAGE = "Username must be at least 6 characters.";

const username = () => page.getByLabelText("Username", { exact: true });
const submit = () => page.getByRole("button", { name: "Submit", exact: true });
const errorMessage = () => page.getByText(/username must be at least 6 characters/i).query();

test("when typing a valid username, should not show an error message", async () => {
  const onSubmitted = vi.fn();
  await render(FormFieldHarness, { onSubmitted });
  await userEvent.fill(username(), "mockuser");
  await userEvent.click(submit());

  await expect.poll(() => onSubmitted.mock.calls.length).toBe(1);
  await expect.element(username()).toHaveValue("mockuser");
  expect(errorMessage()).toBeNull();
});

test("when typing a short username, should show an error message", async () => {
  await render(FormFieldHarness);
  await userEvent.fill(username(), "fail");
  await userEvent.click(submit());

  await expect.element(page.getByText(SHORT_MESSAGE, { exact: true })).toBeInTheDocument();
});
