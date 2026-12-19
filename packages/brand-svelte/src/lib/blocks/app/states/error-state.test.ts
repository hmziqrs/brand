import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import ErrorState from "./error-state.svelte";

afterEach(cleanup);

test("Error, retry in progress", async () => {
  render(ErrorState, { onRetry: () => new Promise<void>(() => {}) });
  await fireEvent.click(screen.getByRole("button"));
  const root = document.querySelector<HTMLElement>('[data-slot="error-state"]');
  if (!root) throw new Error("error state did not render");
  expect(root.getAttribute("data-retrying")).toBe("true");
});
