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
