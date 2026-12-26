import { describe, expect, it } from "bun:test";
import { mountContourField } from "../src/motion/contour-field";

const rootWith = (context: unknown) =>
  ({
    querySelector: (selector: string) => (selector === "canvas" ? { getContext: () => context } : {}),
  }) as unknown as HTMLElement;

describe("contour field", () => {
  it("stays blank and cleans up safely without WebGL", () => {
    const stop = mountContourField(rootWith(null));
    expect(() => stop()).not.toThrow();
  });
});
