import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import FormActionHarness from "../../../../test/form-action-harness.svelte";

afterEach(cleanup);

const settle = () => new Promise((resolve) => setTimeout(resolve, 90));

const submitUsername = async (text: string) => {
  await fireEvent.input(screen.getByLabelText("Username"), { target: { value: text } });
  await fireEvent.click(screen.getByRole("button", { name: "Submit" }));
};

test("Server Action Accepts A Valid Username", async () => {
  render(FormActionHarness);
  await submitUsername("mockuser");
  await settle();

  expect(screen.queryByText(/username must be at least 6 characters/i)).toBeNull();
});

test("Server Action Rejects A Short Username", async () => {
  render(FormActionHarness);
  await submitUsername("fail");

  expect(await screen.findByText("Username must be at least 6 characters.")).toBeTruthy();
  await waitFor(() => {
    expect(document.querySelector('[data-slot="field-error"]')?.textContent ?? "").toContain(
      "Username must be at least 6 characters.",
    );
  });
});
