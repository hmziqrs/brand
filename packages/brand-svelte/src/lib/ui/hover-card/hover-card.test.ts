import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import HoverCardHarness from "../../../../test/hover-card-harness.svelte";

const CONTENT = "The React Framework - created and maintained by @vercel.";

test("when hovering over trigger, should show hover card content", async () => {
  render(HoverCardHarness);
  const trigger = screen.getByText("Hover");

  await fireEvent.pointerEnter(trigger);
  expect(await screen.findByText(CONTENT)).toBeTruthy();

  await fireEvent.pointerLeave(trigger);
  await waitFor(() => {
    expect(screen.queryByText(CONTENT)).toBeNull();
  });
});
