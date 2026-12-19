import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import PopoverHarness from "../../../../test/popover-harness.svelte";

test("Should Open Close", async () => {
  render(PopoverHarness);

  const trigger = screen.getByRole("button", { name: "Share" });

  await fireEvent.click(trigger);
  await waitFor(() => expect(screen.queryByText("Share this page")).not.toBeNull());

  await fireEvent.click(trigger);
  await waitFor(() => expect(screen.queryByText("Share this page")).toBeNull());
});
