import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { focusRing } from "@hmziqrs/brand-core/recipes";
import { startRenderer, type Renderer } from "./render.ts";

let renderer: Renderer | null = null;

beforeAll(async () => {
  renderer = await startRenderer();
});
afterAll(async () => {
  await renderer?.close();
});

function draw(
  path: string,
  props: Record<string, unknown> = {},
  slots: Record<string, string> = {},
  locals: object = {},
): Promise<string> {
  if (!renderer) throw new Error("the render server did not start");
  return renderer.render(path, { props, slots, locals });
}

const tagWith = (html: string, part: string): string =>
  (html.match(/<[a-z][^<>]*(?:"[^"]*"[^<>]*)*>/g) ?? []).find((tag) => tag.includes(part)) ?? "";
const attribute = (tag: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const insetRing = [...focusRing.split(" "), "focus-visible:ring-inset"];
const expectInsetRing = (tag: string) => {
  for (const name of insetRing) expect(attribute(tag, "class")?.split(" ")).toContain(name);
};

describe("RailGroup", () => {
  it("names its list by its title, with a new id per group", async () => {
    const onePage = {};
    const group = (props: Record<string, unknown>) => draw("components/rail-group.astro", props, {}, onePage);
    const first = await group({ title: "Start", listId: "a" });
    const second = await group({ title: "Reference", collapsible: true, listId: "b" });
    const ids = [first, second].map((html) => {
      const id = attribute(tagWith(html, "<ul"), "aria-labelledby");
      expect(id).toBeTruthy();
      expect(html).toContain(` id="${id}"`);
      return id;
    });
    expect(new Set(ids).size).toBe(2);
  }, 15_000);
});

describe("ListRow", () => {
  it("shows the focus ring on a row that is a link, and none on a plain one", async () => {
    expectInsetRing(tagWith(await draw("components/list-row.astro", { href: "/a" }, { title: "A" }), "list-row"));
    const plain = tagWith(await draw("components/list-row.astro", {}, { title: "A" }), 'data-slot="list-row"');
    expect(plain).not.toContain("focus-visible:ring");
  }, 15_000);
});

describe("TerminalBody", () => {
  const body = async (props: Record<string, unknown> = {}) =>
    tagWith(await draw("components/terminal-body.astro", props), 'data-slot="terminal-body"');

  it("is a named region the keyboard can scroll", async () => {
    const tag = await body();
    expect(attribute(tag, "tabindex")).toBe("0");
    expect(attribute(tag, "role")).toBe("region");
    expect(attribute(tag, "aria-label")).toBe("Terminal output");
    expectInsetRing(tag);
  }, 15_000);

  it("takes the caller's name", async () => {
    expect(attribute(await body({ labels: { region: "Build log" } }), "aria-label")).toBe("Build log");
    expect(attribute(await body({ "aria-label": "Test log" }), "aria-label")).toBe("Test log");
  });
});

describe("Table", () => {
  const container = async (props: Record<string, unknown> = {}, content = "<tbody></tbody>") => {
    const html = await draw("starwind/table/Table.astro", props, { default: content });
    return { html, tag: tagWith(html, 'data-slot="table-container"') };
  };

  it("scrolls inside a named region the keyboard can reach", async () => {
    const { tag } = await container();
    expect(attribute(tag, "tabindex")).toBe("0");
    expect(attribute(tag, "role")).toBe("region");
    expect(attribute(tag, "aria-label")).toBe("Table");
    expectInsetRing(tag);
  }, 15_000);

  it("takes the name the caller gave the table", async () => {
    expect(attribute((await container({ "aria-label": "Prices" })).tag, "aria-label")).toBe("Prices");
    const labelled = (await container({ "aria-labelledby": "plans" })).tag;
    expect(attribute(labelled, "aria-labelledby")).toBe("plans");
    expect(attribute(labelled, "aria-label")).toBeUndefined();
  });

  it("is named by its caption, keeping a caption id the caller wrote", async () => {
    const made = await container({}, "<caption>Prices</caption>");
    const id = attribute(made.tag, "aria-labelledby");
    expect(id).toBeTruthy();
    expect(made.html).toContain(`<caption id="${id}">Prices</caption>`);
    expect(attribute(made.tag, "aria-label")).toBeUndefined();
    const own = await container({}, '<caption class="x" id="mine">Prices</caption>');
    expect(attribute(own.tag, "aria-labelledby")).toBe("mine");
  });
});

describe("SidebarInset", () => {
  it("is the main landmark unless the page already has one", async () => {
    const inset = async (props: Record<string, unknown>) =>
      tagWith(await draw("starwind/sidebar/SidebarInset.astro", props), 'data-slot="sidebar-inset"');
    expect(await inset({})).toMatch(/^<main\b/);
    const plain = await inset({ as: "div" });
    expect(plain).toMatch(/^<div\b/);
    expect(attribute(plain, "as")).toBeUndefined();
  }, 15_000);
});

describe("DocsSearch", () => {
  it("calls its close button after the search it closes", async () => {
    const close = async (labels?: Record<string, string>) =>
      attribute(
        tagWith(await draw("blocks/content/docs-search.astro", { items: [], labels }), "data-docs-search-close"),
        "aria-label",
      );
    expect(await close()).toBe("Close search");
    expect(await close({ close: "Done" })).toBe("Done");
  }, 15_000);
});
