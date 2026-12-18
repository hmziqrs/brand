import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { toast } from "svelte-sonner";
import SonnerHarness from "../../../../test/sonner-harness.svelte";

const toastCount = () => document.querySelectorAll("[data-sonner-toast]").length;

const resetToasts = async () => {
  toast.dismiss();
  await expect.poll(toastCount).toBe(0);
};

test("when clicking Show Toast button, should show a toast", async () => {
  await render(SonnerHarness);
  await resetToasts();

  const show = page.getByRole("button", { name: "Show Toast", exact: true });
  await userEvent.click(show);
  await expect.poll(toastCount).toBe(1);

  await userEvent.click(show);
  await userEvent.click(show);
  await expect.poll(toastCount).toBe(3);
});

test("when clicking the close button, should close the toast", async () => {
  await render(SonnerHarness);
  await resetToasts();

  await userEvent.click(page.getByRole("button", { name: "Show Toast", exact: true }));
  await expect.poll(toastCount).toBe(1);

  const undo = page.getByRole("button", { name: "Undo", exact: true });
  await expect.element(undo).toBeVisible();
  await userEvent.click(undo);
  await expect.poll(toastCount, { timeout: 5000 }).toBe(0);
});
