import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import TooltipHarness from "../../../../test/tooltip-harness.svelte";

test("Should Show On Hover", async () => {
  render(TooltipHarness);
  const trigger = screen.getByRole("button", { name: "Add" });

  await fireEvent.pointerMove(trigger);
  await fireEvent.pointerEnter(trigger);
  await waitFor(() => expect(screen.queryByText("Add to library")).not.toBeNull());

  await fireEvent.pointerLeave(trigger);
  await waitFor(() => expect(screen.queryByText("Add to library")).toBeNull());
});
