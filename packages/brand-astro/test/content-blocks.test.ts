import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { join } from "node:path";
import { startRenderer, type Renderer } from "./render.ts";

let renderer: Renderer | null = null;

beforeAll(async () => {
  renderer = await startRenderer(join(import.meta.dir, "always-slash-site.ts"));
});
afterAll(async () => {
  await renderer?.close();
});

function draw(path: string, props: Record<string, unknown> = {}, slots: Record<string, string> = {}): Promise<string> {
  if (!renderer) throw new Error("the render server did not start");
  return renderer.render(path, { props, slots });
}

const wordsOf = (html: string): string =>
  html
    .replace(/<script\b[\s\S]*?<\/script>/g, "")
    .replace(/<(?:"[^"]*"|[^">])*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

describe("NewsletterForm", () => {
  it("posts to the endpoint as written behind the base path, also when pages end with a slash", async () => {
    expect(await draw("components/newsletter-form.astro")).toContain('action="/app/api/subscribe"');
  }, 15_000);

  it("leaves an endpoint on another host alone", async () => {
    const config = { action: "https://mail.example.com/subscribe" };
    expect(await draw("components/newsletter-form.astro", { config })).toContain(
      'action="https://mail.example.com/subscribe"',
    );
  });
});

describe("PostList", () => {
  const posts = ["One", "Two", "Three"].map((title) => ({ title, date: "2026-05-10", href: `/blog/${title}` }));

  it("puts labels.read on every card, featured or not, with and without promote", async () => {
    const props = { posts, labels: { read: "Open the note" } };
    const cards = await draw("blocks/content/post-list.astro", props);
    expect(cards.match(/Open the note/g)).toHaveLength(3);
    const promoted = await draw("blocks/content/post-list.astro", { ...props, promote: true });
    expect(promoted.match(/Open the note/g)).toHaveLength(6);
    expect(cards + promoted).not.toContain("Read the post");
  }, 15_000);
});

describe("TopicCards", () => {
  const items = [{ topic: "Design", count: 2, minutes: 14 }];
  const href = (topic: string) => `/category/${topic}`;
  const facts = async (labels: Record<string, unknown> = {}) =>
    wordsOf(await draw("blocks/content/topic-cards.astro", { items, href, labels }));

  it("says the count once, inside the words of the label", async () => {
    expect(await facts()).toBe("Design 2 posts · 14 min of reading");
    expect(await facts({ posts: (count: number) => `In total ${count} notes` })).toBe(
      "Design In total 2 notes · 14 min of reading",
    );
  }, 15_000);

  it("keeps the count for a label that leaves it out", async () => {
    expect(await facts({ posts: () => "notes" })).toBe("Design 2 notes · 14 min of reading");
  });
});

describe("DocsSearch", () => {
  it("names the button when a phone hides its words", async () => {
    const html = await draw("blocks/content/docs-search.astro", { items: [], label: "Search the guide" });
    expect(html).toMatch(/<button\b[^>]*aria-label="Search the guide"[^>]*data-docs-search-trigger/);
  }, 15_000);
});

describe("ReadingShell", () => {
  const namesOf = (html: string) =>
    [...html.matchAll(/<aside\b([^>]*)>/g)].map(([, attributes = ""]) => /aria-label="([^"]*)"/.exec(attributes)?.[1]);
  const slots = { start: "<p>Menu</p>", end: "<p>Contents</p>" };

  it("gives its two side landmarks different names", async () => {
    expect(namesOf(await draw("blocks/content/reading-shell.astro", {}, slots))).toEqual(["Pages", "On this page"]);
  }, 15_000);

  it("names the side columns of the other layouts only when asked", async () => {
    const shell = (props: Record<string, unknown>) =>
      draw("blocks/content/reading-shell.astro", { railAt: "lg", ...props }, slots);
    expect(namesOf(await shell({}))).toEqual([undefined, undefined]);
    expect(namesOf(await shell({ labels: { menu: "Series", contents: "Sources" } }))).toEqual(["Series", "Sources"]);
  });
});

describe("DocsLayout", () => {
  it("keeps the group and the locale as search metadata, and out of the indexed text", async () => {
    const page = {
      slug: "guide/retry",
      translationKey: "guide/retry",
      locale: "en",
      title: "Retry",
      group: "Guides",
      groupPath: ["guide"],
    };
    const site = {
      product: "acme",
      base: "/",
      github: "https://github.com/acme/acme",
      locale: "en",
      locales: ["en"],
      start: "guide/retry",
      order: ["guide/retry"],
      menu: [{ group: "Guides", pages: [{ slug: "guide/retry", title: "Retry" }] }],
      pages: { "guide/retry": page },
    };
    const html = await draw("blocks/content/docs-layout.astro", { site, page });
    const tags = html.match(/<span\b[^>]*data-pagefind-meta="(?:group|locale)"[^>]*>/g) ?? [];
    expect(tags).toHaveLength(2);
    for (const tag of tags) expect(tag).toMatch(/\sdata-pagefind-ignore(?=[\s>])/);
    expect(html).toContain('data-pagefind-filter="locale:en"');
  }, 15_000);
});

describe("AskAiBar", () => {
  it("defaults intent to summarize, uses honest Gemini hover titles, and resolves copy-md event URLs", async () => {
    const html = await draw("blocks/content/ask-ai-bar.astro", {
      url: "https://example.com/blog/example-post/",
      title: "The example post",
      markdownUrl: "/blog/example-post.md",
      providers: ["chatgpt", "gemini"],
    });
    expect(html).toContain("summarize%20the%20key%20points%20clearly");
    expect(html).not.toContain("what%20it%20offers");
    expect(html).toContain('data-ask-ai-provider="gemini"');
    expect(html).toContain('title="Ask Gemini"');
    expect(html).not.toContain('title="Prompt copied. Paste it in Gemini."');
    expect(html).toContain('data-ask-ai-copy-md="/blog/example-post.md"');
    expect(html).toContain(
      'data-ask-ai-copy-md="/blog/example-post.md" data-ask-ai-url="https://example.com/blog/example-post.md"',
    );
  }, 15_000);

  it("punctuates sentence variant, omits dangling copy when providers is empty, marks compact as group, and dedupes providers", async () => {
    const sentence = await draw("blocks/content/ask-ai-bar.astro", {
      url: "https://example.com/blog/example-post/",
      variant: "sentence",
    });
    expect(sentence).toContain(">Perplexity</a>.<span");
    const empty = await draw("blocks/content/ask-ai-bar.astro", {
      url: "https://example.com/blog/example-post/",
      variant: "sentence",
      providers: [],
    });
    expect(wordsOf(empty)).toBe("");
    const compact = await draw("blocks/content/ask-ai-bar.astro", {
      url: "https://example.com/blog/example-post/",
      variant: "compact",
      providers: ["chatgpt", "chatgpt", "claude"],
    });
    expect(compact).toContain('role="group"');
    expect(compact.match(/data-ask-ai-provider="chatgpt"/g)).toHaveLength(1);
    expect(compact.match(/data-ask-ai-provider="claude"/g)).toHaveLength(1);
  }, 15_000);
});
