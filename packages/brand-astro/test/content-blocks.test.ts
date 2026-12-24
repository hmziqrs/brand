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
