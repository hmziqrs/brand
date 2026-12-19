import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import AttachmentHarness from "../../../../test/attachment-harness.svelte";

afterEach(cleanup);

test("Action interaction", async () => {
  render(AttachmentHarness, { scene: "action" });

  const remove = screen.getByRole("button", { name: "Remove sales-dashboard.pdf" });
  remove.focus();
  await fireEvent.click(remove);

  expect(document.activeElement).toBe(remove);
});

test("Trigger interaction", () => {
  render(AttachmentHarness, { scene: "trigger" });

  expect(screen.getByRole("button", { name: "Open handoff.md" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Remove handoff.md" })).toBeTruthy();
});
