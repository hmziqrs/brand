import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { workspaces } from "@hmziqrs/brand-core/app/demo-data";
import ActionsHarness from "../../../../../test/actions-harness.svelte";

afterEach(cleanup);

const trigger = (name: string) => screen.getByRole("button", { name });
const dialog = (name: string) => screen.getByRole("alertdialog", { name });
const getSheet = () => screen.getByRole("dialog", { name: "Invite people" });

async function withPhoneViewport(run: () => Promise<void>) {
  const { innerWidth, innerHeight } = window;
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 360 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 740 });
  window.dispatchEvent(new Event("resize"));
  try {
    await run();
  } finally {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: innerWidth });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: innerHeight });
    window.dispatchEvent(new Event("resize"));
  }
}

test("Confirm, destructive", async () => {
  render(ActionsHarness, { scenario: "destructive" });
  await fireEvent.click(trigger("Remove 2 members"));
  expect(dialog("Remove 2 members?")).toBeTruthy();
});

test("Confirm, default", async () => {
  render(ActionsHarness, { scenario: "default" });
  await fireEvent.click(trigger("Sign out everywhere"));
  expect(dialog("Sign out of all devices?")).toBeTruthy();
});

test("Confirm, type to confirm", async () => {
  render(ActionsHarness, { scenario: "delete" });
  await fireEvent.click(trigger("Delete this workspace"));
  expect(dialog("Delete this workspace?")).toBeTruthy();
});

test("Confirm, typed", async () => {
  render(ActionsHarness, { scenario: "delete-hang" });
  await fireEvent.click(trigger("Delete this workspace"));
  const input = within(screen.getByRole("alertdialog")).getByRole("textbox");
  await fireEvent.input(input, { target: { value: workspaces[0].name } });
  expect(trigger("Delete workspace").hasAttribute("disabled")).toBe(false);
});

test("Confirm, pending", async () => {
  render(ActionsHarness, { scenario: "pending" });
  await fireEvent.click(trigger("Remove 2 members"));
  await fireEvent.click(trigger("Remove members"));
  expect(trigger("Remove members").hasAttribute("disabled")).toBe(true);
  expect(dialog("Remove 2 members?")).toBeTruthy();
});

test("Confirm, error", async () => {
  render(ActionsHarness, { scenario: "error" });
  await fireEvent.click(trigger("Delete this workspace"));
  await fireEvent.click(trigger("Delete workspace"));
  await waitFor(() => {
    expect(screen.getByText("We couldn't delete the workspace. Try again.")).toBeTruthy();
  });
  expect(dialog("Delete this workspace?")).toBeTruthy();
});

test("Confirm, mobile", async () => {
  await withPhoneViewport(async () => {
    render(ActionsHarness, { scenario: "destructive" });
    await fireEvent.click(trigger("Remove 2 members"));
    expect(dialog("Remove 2 members?")).toBeTruthy();
  });
});

test("Record sheet", async () => {
  render(ActionsHarness, { scenario: "sheet" });
  await fireEvent.click(trigger("Invite people"));
  expect(getSheet()).toBeTruthy();
});

test("Record sheet, dirty", async () => {
  render(ActionsHarness, { scenario: "sheet-dirty" });
  await fireEvent.click(trigger("Invite people"));
  await fireEvent.click(within(getSheet()).getByRole("button", { name: "Cancel" }));
  await waitFor(
    () => {
      expect(screen.getByRole("button", { name: "Keep editing" })).toBeTruthy();
    },
    { timeout: 5000 },
  );
});

test("Record sheet, pending", async () => {
  render(ActionsHarness, { scenario: "sheet-pending" });
  await fireEvent.click(trigger("Invite people"));
  expect(getSheet()).toBeTruthy();
  const form = document.querySelector<HTMLElement>("#scenario-invite");
  if (!form) throw new Error("scenario invite form did not render");
  expect(form.getAttribute("aria-busy")).toBe("true");
  const submit = document.querySelector<HTMLButtonElement>('button[form="scenario-invite"]');
  if (!submit) throw new Error("scenario invite submit did not render");
  expect(submit.disabled).toBe(true);
});

test("Record sheet, error", async () => {
  render(ActionsHarness, { scenario: "sheet-error" });
  await fireEvent.click(trigger("Invite people"));
  expect(getSheet()).toBeTruthy();
  expect(screen.getByText("We couldn't send these invites. Try again.")).toBeTruthy();
});

test("Record sheet, mobile", async () => {
  await withPhoneViewport(async () => {
    render(ActionsHarness, { scenario: "sheet" });
    await fireEvent.click(trigger("Invite people"));
    expect(getSheet()).toBeTruthy();
  });
});
