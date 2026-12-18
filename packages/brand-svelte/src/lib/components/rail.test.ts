import type {} from "@vitest/browser/matchers";
import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import RailHarness from "../../../test/rail-harness.svelte";

const KEY = "brand-rail:rail-test";

const group = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });
const panelOf = (name: string) => {
  const id = document.querySelector<HTMLElement>(`[data-rail-group-toggle="${name}"]`)?.getAttribute("aria-controls");
  return id ? document.getElementById(id) : null;
};
const marker = () => document.querySelector<HTMLElement>("[data-rail-marker]");

beforeEach(() => {
  localStorage.clear();
});

describe("Rail collapsible groups", () => {
  test("a titled collapsible group is a disclosure button named by its title", async () => {
    await render(RailHarness, { persistKey: undefined });
    await expect.element(group("Reference")).toHaveAttribute("aria-expanded", "true");
    await expect.element(group("Reference")).toHaveAttribute("aria-controls");
    await expect.element(page.getByRole("link", { name: "Props" })).toBeVisible();
  });

  test("the toggle hides the group's links and flips aria-expanded", async () => {
    await render(RailHarness, { persistKey: undefined });
    await group("Reference").click();
    await expect.element(group("Reference")).toHaveAttribute("aria-expanded", "false");
    expect(panelOf("Reference")?.hidden).toBe(true);

    await group("Reference").click();
    await expect.element(group("Reference")).toHaveAttribute("aria-expanded", "true");
    expect(panelOf("Reference")?.hidden).toBe(false);
    await expect.element(page.getByRole("link", { name: "Props" })).toBeVisible();
  });

  test("Space and Enter on the focused heading button both toggle the group", async () => {
    await render(RailHarness, { persistKey: undefined });
    const button = group("Reference").element() as HTMLElement;
    button.focus();

    await userEvent.keyboard(" ");
    await expect.element(group("Reference")).toHaveAttribute("aria-expanded", "false");

    await userEvent.keyboard("{Enter}");
    await expect.element(group("Reference")).toHaveAttribute("aria-expanded", "true");
  });

  test("a folded group survives a remount when a key is set", async () => {
    await render(RailHarness, { persistKey: "rail-test" });
    await group("Reference").click();
    expect(localStorage.getItem(KEY)).toBe('["Reference"]');
    cleanup();

    await render(RailHarness, { persistKey: "rail-test" });
    await expect.element(group("Reference")).toHaveAttribute("aria-expanded", "false");
    expect(panelOf("Reference")?.hidden).toBe(true);
  });

  test("without a key nothing is stored", async () => {
    await render(RailHarness, { persistKey: undefined });
    await group("Reference").click();
    expect(localStorage.length).toBe(0);
  });

  test("the group holding the current page opens on load despite a stored fold", async () => {
    localStorage.setItem(KEY, JSON.stringify(["Start"]));
    await render(RailHarness, { persistKey: "rail-test", current: "rail" });
    await expect.element(group("Start")).toHaveAttribute("aria-expanded", "true");
    expect(panelOf("Start")?.hidden).toBe(false);
    await expect.element(page.getByRole("link", { name: "Rail" })).toBeVisible();
  });

  test("the marker hides while its group is folded and returns when it opens", async () => {
    await render(RailHarness, { persistKey: undefined, current: "rail" });
    await expect.poll(() => marker()?.hasAttribute("data-placed")).toBe(true);

    await group("Start").click();
    await expect.poll(() => marker()?.hasAttribute("data-placed")).toBe(false);

    await group("Start").click();
    await expect.poll(() => marker()?.hasAttribute("data-placed")).toBe(true);
  });
});
