import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/svelte";
import MagazineIndex from "./magazine-index.svelte";

afterEach(cleanup);

const post = (title: string) => ({
  title,
  summary: `About ${title}`,
  date: "2026-06-02",
  topic: "Design",
  href: `/blog/${title}/`,
  cover: { src: `https://example.com/${title}.webp`, alt: `Cover of ${title}` },
});

describe("MagazineIndex", () => {
  test("shows the cover of the lead, large and medium cards", () => {
    const names = ["lead", "large", "second", "medium"];
    render(MagazineIndex, { title: "Notes", topics: ["Design"], lead: "lead", posts: names.map(post) });
    for (const name of names) {
      const [cover] = screen.getAllByAltText(`Cover of ${name}`);
      expect(cover?.getAttribute("src")).toBe(`https://example.com/${name}.webp`);
    }
  });
});
