import type {} from "@vitest/browser/matchers";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import InputOtpHarness from "../../../../test/input-otp-harness.svelte";

const REGEXP_ONLY_DIGITS = "^[0-9]+$";
const REGEXP_ONLY_DIGITS_AND_CHARS = "^[a-zA-Z0-9]+$";

const otpInput = () => page.getByRole("textbox");

test("Should Accept Text When Typing", async () => {
  const onValueChange = vi.fn();
  const onComplete = vi.fn();
  await render(InputOtpHarness, { pattern: REGEXP_ONLY_DIGITS_AND_CHARS, onValueChange, onComplete });

  await userEvent.click(otpInput());
  await userEvent.keyboard("mocked");
  await expect.poll(() => onValueChange.mock.calls.length).toBe(6);

  await userEvent.keyboard("{Enter}");
  await expect.poll(() => onComplete.mock.calls.length).toBe(1);
});

test("Should Accept Only Numbers When Restricted", async () => {
  const onValueChange = vi.fn();
  const onComplete = vi.fn();
  await render(InputOtpHarness, { pattern: REGEXP_ONLY_DIGITS, onValueChange, onComplete });

  await userEvent.click(otpInput());
  await userEvent.keyboard("mocked");
  await expect.poll(() => onValueChange.mock.calls.length).toBe(0);

  await userEvent.keyboard("123456");
  await expect.poll(() => onValueChange.mock.calls.length).toBe(6);

  await userEvent.keyboard("{Enter}");
  await expect.poll(() => onComplete.mock.calls.length).toBe(1);
});
