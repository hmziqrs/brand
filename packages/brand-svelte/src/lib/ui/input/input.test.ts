import { expect, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { Input } from "$brand/ui/input/index.js";

test("Should Enter Text", async () => {
  render(Input, { class: "w-96", type: "email", placeholder: "Email" });
  const input = screen.getByPlaceholderText("Email");

  await fireEvent.click(input);
  await fireEvent.input(input, { target: { value: "mocked@shadcn.com" } });

  expect((input as HTMLInputElement).value).toBe("mocked@shadcn.com");
});
