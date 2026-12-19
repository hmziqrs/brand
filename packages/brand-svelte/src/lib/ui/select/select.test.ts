import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import SelectHarness from "../../../../test/select-harness.svelte";

const press = async (element: Element) => {
  await fireEvent.pointerMove(element, { pointerType: "mouse" });
  await fireEvent.pointerDown(element, { button: 0, pointerType: "mouse" });
  await fireEvent.pointerUp(element, { button: 0, pointerType: "mouse" });
  await fireEvent.click(element);
};

test("Should Select Option", async () => {
  render(SelectHarness);
  const trigger = screen.getByTitle("Select");

  await press(trigger);
  const option = await screen.findByRole("option", { name: /banana/i });
  await press(option);
  await waitFor(() => expect(trigger.textContent?.toLowerCase()).toContain("banana"));

  await press(trigger);
  const selected = await screen.findByRole("option", { name: /banana/i });
  expect(selected.getAttribute("aria-selected")).toBe("true");
});
