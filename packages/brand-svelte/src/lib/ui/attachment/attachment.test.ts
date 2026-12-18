import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import AttachmentHarness from "../../../../test/attachment-harness.svelte";

test("Action interaction", async () => {
  await render(AttachmentHarness, { scene: "action" });

  const remove = page.getByRole("button", { name: "Remove sales-dashboard.pdf", exact: true });
  await userEvent.click(remove);

  await expect.element(remove).toHaveFocus();
});

test("Trigger interaction", async () => {
  await render(AttachmentHarness, { scene: "trigger" });

  await expect.element(page.getByRole("button", { name: "Open handoff.md", exact: true })).toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Remove handoff.md", exact: true })).toBeInTheDocument();
});
