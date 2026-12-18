import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import AppShellHarness from "../../../../../test/app-shell-harness.svelte";
import { withPhoneViewport } from "../../../../../test/viewport.js";

test("Mobile, sheet open", async () => {
  await withPhoneViewport(async () => {
    await render(AppShellHarness);
    await userEvent.click(page.getByRole("button", { name: /open menu/i }));
    await expect.element(page.getByRole("dialog").getByRole("link", { name: "Members" })).toBeVisible();
  });
});
