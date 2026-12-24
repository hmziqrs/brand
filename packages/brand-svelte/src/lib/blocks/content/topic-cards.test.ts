import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/svelte";
import TopicCards from "./topic-cards.svelte";

afterEach(cleanup);

const facts = (labels: { posts?: (count: number) => string } = {}) => {
  render(TopicCards, {
    items: [{ topic: "Design", count: 2, minutes: 14 }],
    href: (topic: string) => `/category/${topic}`,
    labels,
  });
  const words = screen.getByRole("link").textContent?.replace(/\s+/g, " ").trim();
  cleanup();
  return words;
};

describe("TopicCards", () => {
  test("says the count once, inside the words of the label", () => {
    expect(facts()).toBe("Design 2 posts · 14 min of reading");
    expect(facts({ posts: (count) => `In total ${count} notes` })).toBe("Design In total 2 notes · 14 min of reading");
  });

  test("keeps the count for a label that leaves it out", () => {
    expect(facts({ posts: () => "notes" })).toBe("Design 2 notes · 14 min of reading");
  });
});
