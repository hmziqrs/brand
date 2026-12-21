import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { startRenderer, type Renderer } from "./render.ts";

let renderer: Renderer | null = null;

beforeAll(async () => {
  renderer = await startRenderer();
});
afterAll(async () => {
  await renderer?.close();
});

const FOCUSABLE = /<(a|button|input|select|textarea)\b[^>]*>|<[a-z]+\b[^>]*\stabindex="(?!-)[^"]*"[^>]*>/i;

async function body(slots: Record<string, string> = {}): Promise<string> {
  if (!renderer) throw new Error("the render server did not start");
  const html = await renderer.render("blocks/site/site-layout.astro", {
    props: { head: { title: "Page" }, path: "/" },
    slots: { default: "<h1>Page</h1>", ...slots },
  });
  return html.slice(html.indexOf("<body"));
}

describe("SiteLayout skip link", () => {
  it("is the first focusable element in the body and points at main", async () => {
    const html = await body({ banner: '<a href="/sale">Sale</a>' });
    const first = FOCUSABLE.exec(html)?.[0] ?? "";
    expect(first).toContain('href="#main"');
    expect(first).toContain("sr-only");
    expect(html).toContain(">Skip to content</span></a>");
    expect(html).toMatch(/<main\b[^>]*\sid="main"[^>]*\stabindex="-1"/);
  }, 15_000);

  it("stays when the site renders its own header", async () => {
    const html = await body({ header: '<header><a href="/">Home</a></header>' });
    expect(FOCUSABLE.exec(html)?.[0]).toContain('href="#main"');
  });

  it("forwards legal and legalAfter slots as unescaped HTML in footer-bottom", async () => {
    const html = await body({
      legal: '© 2026 <a href="/legal">Example</a>',
      legalAfter: ' · <a href="/privacy">Privacy</a>',
    });
    const footerStart = html.indexOf('data-slot="footer-bottom"');
    expect(footerStart).toBeGreaterThan(-1);
    const footerHtml = html.slice(footerStart);
    expect(footerHtml).toContain('<a href="/legal">Example</a>');
    expect(footerHtml).toContain('<a href="/privacy">Privacy</a>');
    expect(footerHtml).not.toContain("&lt;a href=");
  });
});
