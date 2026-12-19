import { expect, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/svelte";
import PasswordInput from "./password-input.svelte";

test("Password input, shown", async () => {
  render(PasswordInput, {
    id: "pw-shown",
    name: "password",
    autocomplete: "current-password",
    value: "correct horse",
    "aria-label": "Password",
  });
  await fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(screen.getByLabelText("Password").getAttribute("type")).toBe("text");
});
