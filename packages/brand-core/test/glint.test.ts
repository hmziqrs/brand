import { describe, expect, it } from "bun:test";
import { glintStyle } from "../src/glint";
import { ingotTone } from "../src/logo";
import { signatureSize } from "../src/recipes";

describe("glintStyle", () => {
  it("carries the material's tone and poster", () => {
    expect(glintStyle("copper-sweep", "/poster.webp")).toEqual({
      "--glint-tone": ingotTone("copper-sweep"),
      "--glint-image": 'url("/poster.webp")',
    });
  });

  it("leaves the brand color in place without a material", () => {
    expect(glintStyle(undefined, undefined)).toEqual({});
  });
});

describe("signatureSize", () => {
  it("never grows past 88px", () => {
    expect(signatureSize("hq")).toMatch(/^min\(.+cqw, 88px\)$/);
  });
});
