import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import CommandHarness from "../../../../test/command-harness.svelte";

const input = () => page.getByRole("combobox");
const options = () => page.getByRole("option").elements().length;
const namedOptions = (name: RegExp) => page.getByRole("option", { name }).elements().length;

test("Typing In Combobox", async () => {
  await render(CommandHarness);

  await userEvent.fill(input(), "calen");
  await expect.poll(() => namedOptions(/calendar/i)).toBe(1);

  await userEvent.fill(input(), "se");
  await expect.poll(options).toBeGreaterThan(1);
  await expect.poll(() => namedOptions(/search/i)).toBe(1);

  await userEvent.fill(input(), "story");
  await expect.poll(options).toBe(0);
  await expect.element(page.getByText("No results found.")).toBeInTheDocument();

  await userEvent.fill(input(), "");
  await expect.poll(options).toBeGreaterThanOrEqual(2);
});
