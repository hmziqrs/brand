import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import FormFieldHarness from "../../../../test/form-field-harness.svelte";

afterEach(cleanup);

const SHORT_MESSAGE = "Username must be at least 6 characters.";

const username = () => screen.getByLabelText("Username");
const submit = () => screen.getByRole("button", { name: "Submit" });
const errorMessage = () => screen.queryByText(/username must be at least 6 characters/i);

test("when typing a valid username, should not show an error message", async () => {
  const onSubmitted = mock();
  render(FormFieldHarness, { onSubmitted });
  const input = username();
  await fireEvent.input(input, { target: { value: "mockuser" } });
  await fireEvent.click(submit());

  await waitFor(() => {
    expect(onSubmitted.mock.calls.length).toBe(1);
  });
  expect((input as HTMLInputElement).value).toBe("mockuser");
  expect(errorMessage()).toBeNull();
});

test("when typing a short username, should show an error message", async () => {
  render(FormFieldHarness);
  await fireEvent.input(username(), { target: { value: "fail" } });
  await fireEvent.click(submit());

  expect(await screen.findByText(SHORT_MESSAGE)).toBeTruthy();
});
