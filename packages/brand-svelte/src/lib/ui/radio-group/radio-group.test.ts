import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import RadioGroupHarness from "../../../../test/radio-group-harness.svelte";

const radio = (index: number) => {
  const item = screen.getAllByRole("radio")[index];
  if (!item) throw new Error(`radio at index ${index} is missing`);
  return item;
};

test("Should Toggle Radio", async () => {
  render(RadioGroupHarness);
  await waitFor(() => expect(screen.getAllByRole("radio").length).toBe(3));

  await fireEvent.click(radio(0));
  await waitFor(() => {
    expect(radio(0).getAttribute("aria-checked")).toBe("true");
    expect(radio(1).getAttribute("aria-checked")).not.toBe("true");
  });

  await fireEvent.click(radio(1));
  await waitFor(() => {
    expect(radio(1).getAttribute("aria-checked")).toBe("true");
    expect(radio(0).getAttribute("aria-checked")).not.toBe("true");
  });
});
