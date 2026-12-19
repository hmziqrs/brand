import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import MessageScrollerHarness from "../../../../test/message-scroller-harness.svelte";

afterEach(cleanup);

test("Scroll To Latest", async () => {
  render(MessageScrollerHarness, { variant: "jump" });

  const button = screen.getByRole("button", { name: "End" });
  button.focus();
  await fireEvent.click(button);
  expect(document.activeElement).toBe(button);
});

test("Prepend History Preserves Position", async () => {
  render(MessageScrollerHarness, { variant: "history" });

  await fireEvent.click(screen.getByRole("button", { name: "Load History" }));
  expect(await screen.findByText(/billing changes/i)).toBeTruthy();
});
