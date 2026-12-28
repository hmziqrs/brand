import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import type { Component } from "svelte";
import { compile } from "svelte/compiler";
import LatticeTweaker from "./lattice-tweaker.svelte";
import LogoTweaker from "./logo-tweaker.svelte";
import RingTweaker from "./ring-tweaker.svelte";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const openTab = (name: string) =>
  fireEvent.click(within(screen.getByRole("group", { name: "Panel" })).getByRole("button", { name }));

function exported(container: HTMLElement) {
  const [settings, code] = [...container.querySelectorAll('[data-slot="code-panel"]')].map(
    (el) => el.textContent ?? "",
  );
  return { settings, code };
}

async function paste(text: string) {
  await openTab("Export");
  await fireEvent.input(screen.getByLabelText("Load settings"), { target: { value: text } });
  await fireEvent.click(screen.getByRole("button", { name: "Load" }));
}

test("the ring tool loads back every look it exports", async () => {
  const { container } = render(RingTweaker);
  const looks = [...container.querySelectorAll<HTMLButtonElement>("ul button[aria-pressed]")];
  expect(looks.some((look) => look.textContent?.includes("Nothing moves."))).toBe(true);
  for (const look of looks) {
    await fireEvent.click(look);
    const { settings } = exported(container);
    await paste(settings);
    expect(screen.queryByText("Loaded.")).not.toBeNull();
    expect(exported(container).settings).toBe(settings);
  }
});

test("the ring tool still refuses settings that are not its own", async () => {
  render(RingTweaker);
  for (const text of ["{}", "[]", "3", '{"logo":{}}', '{"rings":{"motion":[]}}', '{"rings":{"motion":null}}']) {
    await paste(text);
    expect(screen.queryByText(/^Those aren't ring settings/)).not.toBeNull();
  }
});

test.each([
  ["a missing group", { turn: null }],
  ["an unknown movement", { brand: "wobble", gray: 7 }],
  ["wrong types", { brand: {}, ripple: { every: "soon", inward: "yes" } }],
  ["a list", []],
])("the ring tool opens after a visit saved %s", (_, saved) => {
  localStorage.setItem("brand-ring-tweaks", JSON.stringify(saved));
  const { container } = render(RingTweaker);
  const { settings } = exported(container);
  cleanup();
  localStorage.clear();
  expect(settings).toBe(exported(render(RingTweaker).container).settings);
});

test("the ring tool keeps the good part of a saved visit", () => {
  localStorage.setItem(
    "brand-ring-tweaks",
    JSON.stringify({ brand: "orbit", orbit: { seconds: 30, reverse: true }, turn: null }),
  );
  const { settings } = exported(render(RingTweaker).container);
  expect(JSON.parse(settings).rings.motion.brand).toEqual({ kind: "orbit", seconds: 30, reverse: true });
});

test.each([
  ["empty colors", { tile: null, color: 4 }],
  ["an unknown material", { material: "unobtainium", materialOn: "both" }],
  ["wrong numbers", { weight: "bold", size: null }],
])("the logo tool opens after a visit saved %s", (_, saved) => {
  localStorage.setItem("brand-logo-tweaks", JSON.stringify(saved));
  const { container } = render(LogoTweaker);
  const { logo } = JSON.parse(exported(container).settings);
  cleanup();
  localStorage.clear();
  const { logo: start } = JSON.parse(exported(render(LogoTweaker).container).settings);
  expect({ ...logo, materialOn: start.materialOn }).toEqual(start);
});

test("the logo tool keeps the good part of a saved visit", () => {
  localStorage.setItem("brand-logo-tweaks", JSON.stringify({ weight: 500, tile: null }));
  const { logo } = JSON.parse(exported(render(LogoTweaker).container).settings);
  expect(logo.weight).toBe(500);
});

const tweakerTabs: readonly [string, string, Component][] = [
  ["ring", "brand-ring-tweaks", RingTweaker],
  ["logo", "brand-logo-tweaks", LogoTweaker],
  ["lattice", "brand-lattice-tweaks", LatticeTweaker],
];

test.each(tweakerTabs)("the %s tool takes every look back from another tab unchanged", async (_, key, Tool) => {
  const { container } = render(Tool);
  const visits: { settings: string; newValue: string | null }[] = [];
  for (const look of container.querySelectorAll("ul button[aria-pressed]")) {
    await fireEvent.click(look);
    visits.push({ settings: exported(container).settings, newValue: localStorage.getItem(key) });
  }
  expect(new Set(visits.map((visit) => visit.settings)).size).toBe(visits.length);
  for (const { settings, newValue } of visits) {
    await fireEvent(window, new StorageEvent("storage", { key, newValue }));
    expect(exported(container).settings).toBe(settings);
  }
});

test("the logo tool offers small files for its material thumbnails", async () => {
  const { container } = render(LogoTweaker);
  await fireEvent.click(screen.getByRole("button", { name: "Material", hidden: true }));
  const thumbs = [...container.querySelectorAll("img")];
  expect(thumbs.length).toBeGreaterThan(0);
  expect(thumbs.filter((img) => !img.srcset.includes("480w") || !img.sizes)).toEqual([]);
});

test("the lattice tool exports code that Svelte compiles", () => {
  const { code } = exported(render(LatticeTweaker).container);
  expect(() => compile(code, {})).not.toThrow();
  expect(code).toContain("<Scene");
  expect(code).not.toContain("className");
});

function stickyPanel(container: HTMLElement) {
  const panel = container.querySelector<HTMLElement>('[data-slot="workbench-panel"]');
  const bar = panel?.firstElementChild;
  if (!panel || !(bar instanceof HTMLElement)) throw new Error("the workbench has no panel bar");
  bar.style.position = "sticky";
  bar.style.top = "300px";
  return { panel, bar, scrollBy: spyOn(window, "scrollBy").mockImplementation(() => {}) };
}

test("a control that gets keyboard focus under the bar moves out from under it", async () => {
  const { container } = render(RingTweaker);
  const { bar, scrollBy } = stickyPanel(container);
  const [covered, clear] = container.querySelectorAll<HTMLButtonElement>("ul button[aria-pressed]");
  spyOn(bar, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 300, 390, 60));
  spyOn(covered, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 310, 180, 100));
  spyOn(clear, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500, 180, 100));

  covered.focus();
  await waitFor(() => expect(scrollBy).toHaveBeenCalledTimes(1));
  expect(scrollBy.mock.calls[0]?.[0]).toMatchObject({ top: -58 });

  clear.focus();
  await new Promise(requestAnimationFrame);
  expect(scrollBy).toHaveBeenCalledTimes(1);
  scrollBy.mockRestore();
});

test("changing tabs brings the panel back below the bar", async () => {
  const { container } = render(RingTweaker);
  const { panel, scrollBy } = stickyPanel(container);
  const placed = spyOn(panel, "getBoundingClientRect");

  placed.mockReturnValue(new DOMRect(0, -500, 390, 2000));
  await openTab("Adjust");
  expect(scrollBy).toHaveBeenCalledTimes(1);
  expect(scrollBy.mock.calls[0]?.[0]).toMatchObject({ top: -800 });

  placed.mockReturnValue(new DOMRect(0, 420, 390, 2000));
  await openTab("Looks");
  expect(scrollBy).toHaveBeenCalledTimes(1);
  scrollBy.mockRestore();
});
