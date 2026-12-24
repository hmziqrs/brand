import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import ReadingShell from "./reading-shell.svelte";

afterEach(cleanup);

const words = (text: string) => createRawSnippet(() => ({ render: () => `<p>${text}</p>` }));
const columns = { start: words("Menu"), end: words("Contents") };
const names = () => [...document.querySelectorAll("aside")].map((aside) => aside.getAttribute("aria-label"));

describe("ReadingShell", () => {
  test("gives its two side landmarks different names", () => {
    render(ReadingShell, columns);
    expect(names()).toEqual(["Pages", "On this page"]);
  });

  test("names the side columns of the other layouts only when asked", () => {
    render(ReadingShell, { ...columns, railAt: "lg" });
    expect(names()).toEqual([null, null]);
    cleanup();
    render(ReadingShell, { ...columns, railAt: "lg", labels: { menu: "Series", contents: "Sources" } });
    expect(names()).toEqual(["Series", "Sources"]);
  });
});
