import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import DocsSearch from "./docs-search.svelte";

type Hit = { data(): Promise<{ url: string; excerpt: string; meta: Record<string, string> }> };
type Pending = { resolve(titles: string[]): void; reject(error: Error): void };

const searches = new Map<string, Pending>();
const hit = (title: string): Hit => ({
  data: () => Promise.resolve({ url: `/docs/${title}/`, excerpt: title, meta: { title } }),
});

await mock.module("docs-search-index", () => ({
  search: (query: string) =>
    new Promise((resolve, reject) => {
      searches.set(query, { resolve: (titles) => resolve({ results: titles.map(hit) }), reject });
    }),
}));

const items = [
  { title: "Install", href: "/docs/install/", slug: "install", locale: "en", group: null },
  { title: "Theme", href: "/docs/theme/", slug: "theme", locale: "en", group: null },
];

const input = () => screen.getByRole("combobox");
const urls = () => screen.queryAllByRole("option").map((option) => option.getAttribute("href"));

async function openSearch() {
  render(DocsSearch, { items, locale: "en", indexUrl: "docs-search-index" });
  await fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(screen.queryAllByRole("option")).toHaveLength(2));
}

async function searchFor(query: string): Promise<Pending> {
  await fireEvent.input(input(), { target: { value: query } });
  await waitFor(() => expect(searches.has(query)).toBe(true));
  const pending = searches.get(query);
  if (!pending) throw new Error(`no search ran for ${query}`);
  return pending;
}

let assign: ReturnType<typeof spyOn>;

beforeEach(() => {
  searches.clear();
  assign = spyOn(window.location, "assign").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  assign.mockRestore();
});

describe("DocsSearch", () => {
  test("names the button when a phone hides its words", () => {
    render(DocsSearch, { items, label: "Search the guide" });
    expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Search the guide");
  });

  test("ignores the Enter that ends an IME composition", async () => {
    await openSearch();
    await fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    await fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 });
    expect(assign).not.toHaveBeenCalled();

    await fireEvent.keyDown(input(), { key: "Enter" });
    expect(assign).toHaveBeenCalledWith("/docs/install/");
  });

  test("leaves a click with a modifier key to the browser", async () => {
    await openSearch();
    const option = screen.getByRole("option", { name: "Theme" });
    expect(await fireEvent.click(option, { metaKey: true })).toBe(true);
    expect(await fireEvent.click(option, { ctrlKey: true })).toBe(true);
    expect(assign).not.toHaveBeenCalled();

    expect(await fireEvent.click(option)).toBe(false);
    expect(assign).toHaveBeenCalledWith("/docs/theme/");
  });

  test("keeps the newer results when an older search answers last", async () => {
    await openSearch();
    const older = await searchFor("ins");
    const newer = await searchFor("theme");
    newer.resolve(["newer"]);
    await waitFor(() => expect(urls()).toEqual(["/docs/newer/"]));

    older.resolve(["older"]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(urls()).toEqual(["/docs/newer/"]);
  });

  test("keeps the newer results and the index when an older search fails last", async () => {
    await openSearch();
    const older = await searchFor("ins");
    const newer = await searchFor("theme");
    newer.resolve(["newer"]);
    await waitFor(() => expect(urls()).toEqual(["/docs/newer/"]));

    older.reject(new Error("offline"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(urls()).toEqual(["/docs/newer/"]);
    expect(await searchFor("again")).toBeTruthy();
  });
});
