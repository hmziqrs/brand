import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import MarkerHarness from "../../../../test/marker-harness.svelte";

afterEach(cleanup);

test("Button Interaction", async () => {
  render(MarkerHarness, { scenario: "button" });
  const button = screen.getByRole("button", { name: /mark as resolved/i });

  button.focus();
  await fireEvent.click(button);

  expect(document.activeElement).toBe(button);
});

test("Status Announced", () => {
  render(MarkerHarness, { scenario: "status" });

  expect(screen.getByRole("status").textContent).toContain("Reading project files");
});
