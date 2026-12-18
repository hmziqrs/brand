import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import AccordionHarness from "../../../../test/accordion-harness.svelte";

const ITEMS = ["Is it accessible?", "Is it styled?", "Is it animated?"];

const trigger = (name: string) => page.getByRole("button", { name, exact: true });

const expandedCount = () => page.getByRole("button", { expanded: true }).elements().length;

test("when accordions are clicked, should open only one item at a time", async () => {
  await render(AccordionHarness, { type: "single" });

  for (const name of ITEMS) {
    await userEvent.click(trigger(name));
    await expect.poll(expandedCount).toBe(1);
    await expect.poll(() => trigger(name).element().getAttribute("aria-expanded")).toBe("true");
  }

  await userEvent.click(trigger(ITEMS[ITEMS.length - 1]));
  await expect.poll(expandedCount).toBe(0);
});

test("when accordions are clicked, should open all items one at a time", async () => {
  await render(AccordionHarness, { type: "multiple" });

  for (let i = 0; i < ITEMS.length; i++) {
    await userEvent.click(trigger(ITEMS[i]));
    await expect.poll(expandedCount).toBe(i + 1);
  }

  for (let i = ITEMS.length - 1; i > 0; i--) {
    await userEvent.click(trigger(ITEMS[i]));
    await expect.poll(expandedCount).toBe(i);
  }

  await userEvent.click(trigger(ITEMS[0]));
  await expect.poll(expandedCount).toBe(0);
});
