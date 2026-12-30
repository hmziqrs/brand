import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, test } from "bun:test";
import FooterFamily from "./footer-family.svelte";

afterEach(cleanup);

const entry = { href: "#a", note: "", material: "copper-sweep" } as const;
const letters = { ...entry, id: "a", name: "letters", symbol: "Le" };
const picture = { ...entry, id: "b", name: "picture", symbol: "Pi", logo: "data:image/webp;base64,UklGRg==" };

function lowered(sites: (typeof letters)[]): boolean[] {
  const { container } = render(FooterFamily, { sites });
  expect([...container.querySelectorAll("li")].filter((row) => row.className)).toEqual([]);
  return [...container.querySelectorAll("a")].map(
    (link) => link.classList.contains("relative") && link.classList.contains("top-0.5"),
  );
}

describe("FooterFamily", () => {
  test("lowers picture marks to the letter marks without changing a box", () => {
    expect(lowered([letters, picture])).toEqual([false, true]);
  });

  test("moves nothing when every mark is a picture", () => {
    expect(lowered([picture])).toEqual([false]);
  });
});
