import { afterEach, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import InputOtpHarness from "../../../../test/input-otp-harness.svelte";

// why: bits-ui schedules uncancelled 0/10/50ms syncTimeouts that dispatch events after happy-dom teardown.
afterEach(async () => {
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 60));
});

const REGEXP_ONLY_DIGITS = "^[0-9]+$";
const REGEXP_ONLY_DIGITS_AND_CHARS = "^[a-zA-Z0-9]+$";

const otpInput = () => screen.getByRole("textbox");

const typeChars = async (input: HTMLElement, text: string) => {
  input.focus();
  let current = "";
  for (const ch of text) {
    current += ch;
    await fireEvent.input(input, { target: { value: current } });
  }
};

test("Should Accept Text When Typing", async () => {
  const onValueChange = mock();
  const onComplete = mock();
  render(InputOtpHarness, { pattern: REGEXP_ONLY_DIGITS_AND_CHARS, onValueChange, onComplete });

  const input = otpInput();
  await typeChars(input, "mocked");
  await waitFor(() => {
    expect(onValueChange.mock.calls.length).toBe(6);
  });

  await fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => {
    expect(onComplete.mock.calls.length).toBe(1);
  });
});

test("Should Accept Only Numbers When Restricted", async () => {
  const onValueChange = mock();
  const onComplete = mock();
  render(InputOtpHarness, { pattern: REGEXP_ONLY_DIGITS, onValueChange, onComplete });

  const input = otpInput();
  await typeChars(input, "mocked");
  await waitFor(() => {
    expect(onValueChange.mock.calls.length).toBe(0);
  });

  await typeChars(input, "123456");
  await waitFor(() => {
    expect(onValueChange.mock.calls.length).toBe(6);
  });

  await fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => {
    expect(onComplete.mock.calls.length).toBe(1);
  });
});
