import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import CommandPalette from "./command-palette.svelte";

let assign: ReturnType<typeof spyOn>;

beforeEach(() => {
  assign = spyOn(window.location, "assign").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  assign.mockRestore();
});

function renderPalette() {
  const onselect = mock(() => {});
  render(CommandPalette, {
    modal: false,
    onselect,
    groups: [
      {
        heading: "Pages",
        items: [
          { id: "docs", title: "Docs", href: "/docs/" },
          { id: "theme", title: "Toggle theme" },
        ],
      },
    ],
  });
  return onselect;
}

describe("CommandPalette", () => {
  test("leaves a link clicked with a modifier key to the browser", async () => {
    const onselect = renderPalette();
    const link = screen.getByRole("option", { name: /Docs/ });
    expect(await fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(await fireEvent.click(link, { ctrlKey: true })).toBe(true);
    expect(onselect).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();

    await fireEvent.click(link);
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith("/docs/");
  });

  test("runs an item without a link whatever key is held", async () => {
    const onselect = renderPalette();
    await fireEvent.click(screen.getByRole("option", { name: /Toggle theme/ }), { metaKey: true });
    expect(onselect).toHaveBeenCalledTimes(1);
  });
});
