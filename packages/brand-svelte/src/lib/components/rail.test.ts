import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import RailHarness from "../../../test/rail-harness.svelte";

const KEY = "brand-rail:rail-test";

const group = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });
const panelOf = (name: string) => {
  const id = document.querySelector<HTMLElement>(`[data-rail-group-toggle="${name}"]`)?.getAttribute("aria-controls");
  return id ? document.getElementById(id) : null;
};
const marker = () => document.querySelector<HTMLElement>("[data-rail-marker]");

beforeEach(() => {
  localStorage.clear();
});

afterEach(cleanup);

describe("Rail collapsible groups", () => {
  test("a titled collapsible group is a disclosure button named by its title", () => {
    render(RailHarness, { persistKey: undefined });
    expect(group("Reference").getAttribute("aria-expanded")).toBe("true");
    expect(group("Reference").hasAttribute("aria-controls")).toBe(true);
    expect(screen.getByRole("link", { name: "Props" })).toBeTruthy();
  });

  test("the toggle hides the group's links and flips aria-expanded", async () => {
    render(RailHarness, { persistKey: undefined });
    await fireEvent.click(group("Reference"));
    expect(group("Reference").getAttribute("aria-expanded")).toBe("false");
    expect(panelOf("Reference")?.hidden).toBe(true);

    await fireEvent.click(group("Reference"));
    expect(group("Reference").getAttribute("aria-expanded")).toBe("true");
    expect(panelOf("Reference")?.hidden).toBe(false);
    expect(screen.getByRole("link", { name: "Props" })).toBeTruthy();
  });

  test("Space and Enter on the focused heading button both toggle the group", async () => {
    render(RailHarness, { persistKey: undefined });
    const button = group("Reference");
    button.focus();

    await fireEvent.keyDown(button, { key: " " });
    await fireEvent.keyUp(button, { key: " " });
    await fireEvent.click(button);
    expect(group("Reference").getAttribute("aria-expanded")).toBe("false");

    await fireEvent.keyDown(button, { key: "Enter" });
    await fireEvent.click(button);
    expect(group("Reference").getAttribute("aria-expanded")).toBe("true");
  });

  test("a folded group survives a remount when a key is set", async () => {
    render(RailHarness, { persistKey: "rail-test" });
    await fireEvent.click(group("Reference"));
    expect(localStorage.getItem(KEY)).toBe('["Reference"]');
    cleanup();

    render(RailHarness, { persistKey: "rail-test" });
    expect(group("Reference").getAttribute("aria-expanded")).toBe("false");
    expect(panelOf("Reference")?.hidden).toBe(true);
  });

  test("without a key nothing is stored", async () => {
    render(RailHarness, { persistKey: undefined });
    await fireEvent.click(group("Reference"));
    expect(localStorage.length).toBe(0);
  });

  test("the group holding the current page opens on load despite a stored fold", () => {
    localStorage.setItem(KEY, JSON.stringify(["Start"]));
    render(RailHarness, { persistKey: "rail-test", current: "rail" });
    expect(group("Start").getAttribute("aria-expanded")).toBe("true");
    expect(panelOf("Start")?.hidden).toBe(false);
    expect(screen.getByRole("link", { name: "Rail" })).toBeTruthy();
  });

  test("the marker hides while its group is folded and returns when it opens", async () => {
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetParent");
    Object.defineProperty(HTMLElement.prototype, "offsetParent", {
      configurable: true,
      get(this: HTMLElement) {
        return this.closest("[hidden]") ? null : document.body;
      },
    });
    try {
      render(RailHarness, { persistKey: undefined, current: "rail" });
      await waitFor(() => {
        expect(marker()?.hasAttribute("data-placed")).toBe(true);
      });

      await fireEvent.click(group("Start"));
      await waitFor(() => {
        expect(marker()?.hasAttribute("data-placed")).toBe(false);
      });

      await fireEvent.click(group("Start"));
      await waitFor(() => {
        expect(marker()?.hasAttribute("data-placed")).toBe(true);
      });
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, "offsetParent", original);
      else delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
    }
  });
});
