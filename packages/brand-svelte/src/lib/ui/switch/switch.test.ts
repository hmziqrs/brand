import { expect, test } from "bun:test";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import SwitchHarness from "../../../../test/switch-harness.svelte";

test("when clicking the switch, should toggle it on and off", async () => {
  render(SwitchHarness);
  const toggle = screen.getByRole("switch");

  await fireEvent.click(toggle);
  await waitFor(() => expect(toggle.getAttribute("aria-checked")).toBe("true"));

  await fireEvent.click(toggle);
  await waitFor(() => expect(toggle.getAttribute("aria-checked")).toBe("false"));
});
