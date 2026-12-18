import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import PasswordInput from "./password-input.svelte";

test("Password input, shown", async () => {
  await render(PasswordInput, {
    id: "pw-shown",
    name: "password",
    autocomplete: "current-password",
    value: "correct horse",
    "aria-label": "Password",
  });
  await userEvent.click(page.getByRole("button", { name: "Show password", exact: true }));
  await expect.element(page.getByLabelText("Password", { exact: true })).toHaveAttribute("type", "text");
});
