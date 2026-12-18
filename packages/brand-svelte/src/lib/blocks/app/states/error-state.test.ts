import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import ErrorState from "./error-state.svelte";

test("Error, retry in progress", async () => {
  await render(ErrorState, { onRetry: () => new Promise<void>(() => {}) });
  await userEvent.click(page.getByRole("button"));
  const root = document.querySelector<HTMLElement>('[data-slot="error-state"]');
  if (!root) throw new Error("error state did not render");
  await expect.element(page.elementLocator(root)).toHaveAttribute("data-retrying", "true");
});
