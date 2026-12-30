import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { startRenderer, type Renderer } from "./render.ts";

let renderer: Renderer | null = null;

beforeAll(async () => {
  renderer = await startRenderer();
}, 30_000);
afterAll(async () => {
  await renderer?.close();
});

const letters = { id: "a", name: "letters", symbol: "Le", href: "#a" };
const picture = { id: "b", name: "picture", symbol: "Pi", href: "#b", logo: "data:image/webp;base64,UklGRg==" };

async function lowered(sites: object[]): Promise<boolean[]> {
  if (!renderer) throw new Error("the render server did not start");
  const html = await renderer.render("components/footer-family.astro", { props: { sites } });
  expect(html).not.toMatch(/<li\b[^>]*class=/);
  return (html.match(/<a\b[^>]*>/g) ?? []).map((link) => /class="[^"]*\brelative top-0\.5\b/.test(link));
}

describe("FooterFamily", () => {
  it("lowers picture marks to the letter marks without changing a box", async () => {
    expect(await lowered([letters, picture])).toEqual([false, true]);
  }, 30_000);

  it("moves nothing when every mark is a picture", async () => {
    expect(await lowered([picture])).toEqual([false]);
  });
});
