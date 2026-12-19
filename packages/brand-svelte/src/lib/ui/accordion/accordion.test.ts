import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import AccordionHarness from "../../../../test/accordion-harness.svelte";

afterEach(cleanup);

const ITEMS = ["Is it accessible?", "Is it styled?", "Is it animated?"];

const trigger = (name: string) => screen.getByRole("button", { name });

const expandedCount = () => screen.queryAllByRole("button", { expanded: true }).length;

test("when accordions are clicked, should open only one item at a time", async () => {
  render(AccordionHarness, { type: "single" });

  for (const name of ITEMS) {
    await fireEvent.click(trigger(name));
    await waitFor(() => expect(expandedCount()).toBe(1));
    expect(trigger(name).getAttribute("aria-expanded")).toBe("true");
  }

  await fireEvent.click(trigger(ITEMS[ITEMS.length - 1]));
  await waitFor(() => expect(expandedCount()).toBe(0));
});

test("when accordions are clicked, should open all items one at a time", async () => {
  render(AccordionHarness, { type: "multiple" });

  for (let i = 0; i < ITEMS.length; i++) {
    await fireEvent.click(trigger(ITEMS[i]));
    await waitFor(() => expect(expandedCount()).toBe(i + 1));
  }

  for (let i = ITEMS.length - 1; i > 0; i--) {
    await fireEvent.click(trigger(ITEMS[i]));
    await waitFor(() => expect(expandedCount()).toBe(i));
  }

  await fireEvent.click(trigger(ITEMS[0]));
  await waitFor(() => expect(expandedCount()).toBe(0));
});
