import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import MessageHarness from "../../../../test/message-harness.svelte";

test("Copy Action", async () => {
  await render(MessageHarness, { variant: "copy" });

  const button = page.getByRole("button", { name: "Copy message", exact: true });
  await userEvent.click(button);
  await expect.element(button).toHaveFocus();
});

test("Retry Action", async () => {
  await render(MessageHarness, { variant: "retry" });

  const button = page.getByRole("button", { name: "Retry message", exact: true });
  await userEvent.click(button);
  await expect.element(button).toHaveFocus();
});
