import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { focusRing } from "@hmziqrs/brand-core/recipes";
import DocsSearch from "../blocks/content/docs-search.svelte";
import SidebarInset from "../ui/sidebar/sidebar-inset.svelte";
import Table from "../ui/table/table.svelte";
import ListRow from "./list-row.svelte";
import RailGroup from "./rail-group.svelte";
import TerminalBody from "./terminal-body.svelte";

await mock.module("$app/navigation", () => ({ afterNavigate: () => {} }));
const { default: DocsLayout } = await import("../blocks/content/docs-layout.svelte");

const html = (markup: string) => createRawSnippet(() => ({ render: () => markup }));
const find = (selector: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`nothing matches ${selector}`);
  return el;
};
const insetRing = [...focusRing.split(" "), "focus-visible:ring-inset"];
const expectInsetRing = (el: HTMLElement) => {
  for (const name of insetRing) expect(el.className.split(" ")).toContain(name);
};

afterEach(cleanup);

describe("RailGroup", () => {
  test("names its list by its title, with a new id per group", () => {
    render(RailGroup, { title: "Start", listId: "a" });
    render(RailGroup, { title: "Reference", collapsible: true, listId: "b" });
    const ids = ["a", "b"].map((list) => find(`#${list}`).getAttribute("aria-labelledby") ?? "");
    expect(ids.map((id) => document.getElementById(id)?.textContent?.trim())).toEqual(["Start", "Reference"]);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("ListRow", () => {
  test("shows the focus ring on a row that is a link, and none on a plain one", () => {
    render(ListRow, { href: "/a", title: html("<span>A</span>") });
    expectInsetRing(find("a"));
    cleanup();
    render(ListRow, { title: html("<span>A</span>") });
    expect(find('[data-slot="list-row"]').className).not.toContain("focus-visible:ring");
  });
});

describe("TerminalBody", () => {
  const body = () => find('[data-slot="terminal-body"]');

  test("is a named region the keyboard can scroll", () => {
    render(TerminalBody);
    expect(screen.getByRole("region", { name: "Terminal output" })).toBe(body());
    expect(body().getAttribute("tabindex")).toBe("0");
    expectInsetRing(body());
  });

  test("takes the caller's name", () => {
    render(TerminalBody, { labels: { region: "Build log" } });
    expect(body().getAttribute("aria-label")).toBe("Build log");
    cleanup();
    render(TerminalBody, { "aria-label": "Test log" });
    expect(body().getAttribute("aria-label")).toBe("Test log");
  });
});

describe("Table", () => {
  const container = () => find('[data-slot="table-container"]');

  test("scrolls inside a named region the keyboard can reach", () => {
    render(Table);
    expect(screen.getByRole("region", { name: "Table" })).toBe(container());
    expect(container().getAttribute("tabindex")).toBe("0");
    expectInsetRing(container());
  });

  test("takes the name the caller gave the table", () => {
    render(Table, { "aria-label": "Prices" });
    expect(container().getAttribute("aria-label")).toBe("Prices");
    cleanup();
    render(Table, { "aria-labelledby": "plans" });
    expect(container().getAttribute("aria-labelledby")).toBe("plans");
    expect(container().hasAttribute("aria-label")).toBe(false);
  });

  test("is named by its caption, keeping a caption id the caller wrote", async () => {
    render(Table, { children: html("<caption>Prices</caption>") });
    await waitFor(() => expect(container().getAttribute("aria-labelledby")).toBe(find("caption").id));
    expect(find("caption").id).not.toBe("");
    expect(container().hasAttribute("aria-label")).toBe(false);
    cleanup();
    render(Table, { children: html('<caption id="mine">Prices</caption>') });
    await waitFor(() => expect(container().getAttribute("aria-labelledby")).toBe("mine"));
  });
});

describe("SidebarInset", () => {
  test("is the main landmark unless the page already has one", () => {
    const inset = () => find('[data-slot="sidebar-inset"]');
    render(SidebarInset);
    expect(inset().tagName).toBe("MAIN");
    cleanup();
    render(SidebarInset, { as: "div" });
    expect(inset().tagName).toBe("DIV");
    expect(inset().hasAttribute("as")).toBe(false);
  });
});

describe("DocsSearch", () => {
  const items = [{ title: "Install", href: "/docs/install/", slug: "install", locale: "en", group: null }];

  test("calls its close button after the search it closes", async () => {
    render(DocsSearch, { items, locale: "en", indexUrl: "no-index" });
    await fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Close search" })).toBeTruthy());
  });
});

describe("DocsLayout heading links", () => {
  const page = { slug: "guide", translationKey: "guide", locale: "en", title: "Guide", groupPath: [] };
  const site = {
    product: "Example",
    base: "https://example.com",
    github: "https://github.com/example/example",
    locale: "en",
    locales: ["en"],
    start: "guide",
    order: ["guide"],
    menu: [{ group: null, pages: [{ title: "Guide", slug: "guide" }] }],
    pages: { guide: page },
  };

  test("keeps the copy button out of the heading's name", async () => {
    render(DocsLayout, {
      site,
      page,
      chrome: false,
      children: html(
        '<div><h2 id="install">Install <code>bun</code></h2><h3 id="named" aria-label="Kept">Named</h3></div>',
      ),
    });
    await waitFor(() => expect(find("#install").querySelector("[data-slot='copy-button']")).toBeTruthy());
    expect(find("#install").getAttribute("aria-label")).toBe("Install bun");
    expect(find("#named").getAttribute("aria-label")).toBe("Kept");
  });
});
