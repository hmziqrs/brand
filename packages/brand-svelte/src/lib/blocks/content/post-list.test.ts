import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/svelte";
import PostList from "./post-list.svelte";

afterEach(cleanup);

const posts = ["One", "Two", "Three"].map((title) => ({ title, date: "2026-05-10", href: `/blog/${title}` }));

describe("PostList", () => {
  test("puts labels.read on every card, featured or not, with and without promote", () => {
    const props = { posts, labels: { read: "Open the note" } };
    render(PostList, props);
    expect(screen.getAllByText("Open the note")).toHaveLength(3);
    cleanup();
    render(PostList, { ...props, promote: true });
    expect(screen.getAllByText("Open the note")).toHaveLength(6);
  });
});
