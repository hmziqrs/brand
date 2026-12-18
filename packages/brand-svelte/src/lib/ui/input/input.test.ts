import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { Input } from "$brand/ui/input/index.js";

test("Should Enter Text", async () => {
  await render(Input, { class: "w-96", type: "email", placeholder: "Email" });
  const input = page.getByPlaceholder("Email", { exact: true });

  await userEvent.click(input);
  await userEvent.fill(input, "mocked@shadcn.com");

  await expect.element(input).toHaveValue("mocked@shadcn.com");
});
