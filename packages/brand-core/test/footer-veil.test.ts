import { readFileSync } from "node:fs";
import { describe, expect, it } from "bun:test";

const css = readFileSync(new URL("../footer-veil.css", import.meta.url), "utf8");
const textless = [
  '[data-slot="footer-body"]::before',
  '[data-slot="footer-stage"] [data-slot="contour-field"]',
  '[data-slot="footer-floor"]',
];
const fading = /(?:^|;)\s*(?:-webkit-)?(?:mask(?:-image)?|opacity|filter)\s*:/;

describe("the contour footer", () => {
  it("never masks or dims a part that holds text", () => {
    const selectors = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body = ""]) => fading.test(body))
      .flatMap(([, selector = ""]) => selector.split(",").map((part) => part.trim()));
    expect(selectors.length).toBeGreaterThan(0);
    expect(selectors.filter((selector) => !textless.some((end) => selector.endsWith(end)))).toEqual([]);
  });
});
