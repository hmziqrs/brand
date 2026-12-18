import type {} from "@vitest/browser/matchers";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { workspaces } from "@hmziqrs/brand-core/app/demo-data";
import ActionsHarness from "../../../../../test/actions-harness.svelte";
import { withPhoneViewport } from "../../../../../test/viewport.js";

const trigger = (name: string) => page.getByRole("button", { name, exact: true });
const dialog = (name: string) => page.getByRole("alertdialog", { name });
const sheet = page.getByRole("dialog", { name: "Invite people" });

test("Confirm, destructive", async () => {
  await render(ActionsHarness, { scenario: "destructive" });
  await userEvent.click(trigger("Remove 2 members"));
  await expect.element(dialog("Remove 2 members?")).toBeVisible();
});

test("Confirm, default", async () => {
  await render(ActionsHarness, { scenario: "default" });
  await userEvent.click(trigger("Sign out everywhere"));
  await expect.element(dialog("Sign out of all devices?")).toBeVisible();
});

test("Confirm, type to confirm", async () => {
  await render(ActionsHarness, { scenario: "delete" });
  await userEvent.click(trigger("Delete this workspace"));
  await expect.element(dialog("Delete this workspace?")).toBeVisible();
});

test("Confirm, typed", async () => {
  await render(ActionsHarness, { scenario: "delete-hang" });
  await userEvent.click(trigger("Delete this workspace"));
  await userEvent.fill(page.getByRole("alertdialog").getByRole("textbox"), workspaces[0].name);
  await expect.element(trigger("Delete workspace")).toBeEnabled();
});

test("Confirm, pending", async () => {
  await render(ActionsHarness, { scenario: "pending" });
  await userEvent.click(trigger("Remove 2 members"));
  await userEvent.click(trigger("Remove members"));
  await expect.element(trigger("Remove members")).toBeDisabled();
  await expect.element(dialog("Remove 2 members?")).toBeVisible();
});

test("Confirm, error", async () => {
  await render(ActionsHarness, { scenario: "error" });
  await userEvent.click(trigger("Delete this workspace"));
  await userEvent.click(trigger("Delete workspace"));
  await expect.element(page.getByText("We couldn't delete the workspace. Try again.")).toBeVisible();
  await expect.element(dialog("Delete this workspace?")).toBeVisible();
});

test("Confirm, mobile", async () => {
  await withPhoneViewport(async () => {
    await render(ActionsHarness, { scenario: "destructive" });
    await userEvent.click(trigger("Remove 2 members"));
    await expect.element(dialog("Remove 2 members?")).toBeVisible();
  });
});

test("Record sheet", async () => {
  await render(ActionsHarness, { scenario: "sheet" });
  await userEvent.click(trigger("Invite people"));
  await expect.element(sheet).toBeVisible();
});

test("Record sheet, dirty", async () => {
  await render(ActionsHarness, { scenario: "sheet-dirty" });
  await userEvent.click(trigger("Invite people"));
  await userEvent.click(sheet.getByRole("button", { name: "Cancel", exact: true }));
  await expect
    .element(page.getByRole("button", { name: "Keep editing", exact: true }), { timeout: 5000 })
    .toBeVisible();
});

test("Record sheet, pending", async () => {
  await render(ActionsHarness, { scenario: "sheet-pending" });
  await userEvent.click(trigger("Invite people"));
  await expect.element(sheet).toBeVisible();
  const form = document.querySelector<HTMLElement>("#scenario-invite");
  if (!form) throw new Error("scenario invite form did not render");
  await expect.element(page.elementLocator(form)).toHaveAttribute("aria-busy", "true");
  const submit = document.querySelector<HTMLButtonElement>('button[form="scenario-invite"]');
  if (!submit) throw new Error("scenario invite submit did not render");
  await expect.element(page.elementLocator(submit)).toBeDisabled();
});

test("Record sheet, error", async () => {
  await render(ActionsHarness, { scenario: "sheet-error" });
  await userEvent.click(trigger("Invite people"));
  await expect.element(sheet).toBeVisible();
  await expect.element(page.getByText("We couldn't send these invites. Try again.")).toBeVisible();
});

test("Record sheet, mobile", async () => {
  await withPhoneViewport(async () => {
    await render(ActionsHarness, { scenario: "sheet" });
    await userEvent.click(trigger("Invite people"));
    await expect.element(sheet).toBeVisible();
  });
});
