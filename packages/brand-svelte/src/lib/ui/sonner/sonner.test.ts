import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { toast } from "svelte-sonner";
import SonnerHarness from "../../../../test/sonner-harness.svelte";

afterEach(cleanup);

const toastCount = () => document.querySelectorAll("[data-sonner-toast]").length;

const resetToasts = async () => {
  toast.dismiss();
  await waitFor(() => expect(toastCount()).toBe(0));
};

test("when clicking Show Toast button, should show a toast", async () => {
  render(SonnerHarness);
  await resetToasts();

  const show = screen.getByRole("button", { name: "Show Toast" });
  await fireEvent.click(show);
  await waitFor(() => expect(toastCount()).toBe(1));

  await fireEvent.click(show);
  await fireEvent.click(show);
  await waitFor(() => expect(toastCount()).toBe(3));
});

test("when clicking the close button, should close the toast", async () => {
  render(SonnerHarness);
  await resetToasts();

  await fireEvent.click(screen.getByRole("button", { name: "Show Toast" }));
  await waitFor(() => expect(toastCount()).toBe(1));

  const undo = await screen.findByRole("button", { name: "Undo" });
  await fireEvent.click(undo);
  await waitFor(() => expect(toastCount()).toBe(0), { timeout: 5000 });
});
