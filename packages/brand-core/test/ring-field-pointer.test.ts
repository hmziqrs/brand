import { describe, expect, it } from "bun:test";
import { pointerField } from "../src/motion/ring-field";

describe("ring field pointer", () => {
  const box = { left: 10, top: 20, width: 200, height: 100 };

  it("maps the box centre to 0,0 and the corners to -1..1", () => {
    expect(pointerField(110, 70, box)).toEqual({ x: 0, y: 0 });
    expect(pointerField(10, 20, box)).toEqual({ x: -1, y: -1 });
    expect(pointerField(210, 120, box)).toEqual({ x: 1, y: 1 });
  });

  it("ignores a zero-size box so no Infinity or NaN reaches the DOM", () => {
    expect(pointerField(50, 50, { left: 0, top: 0, width: 0, height: 0 })).toBeUndefined();
    expect(pointerField(0, 0, { left: 0, top: 0, width: 0, height: 0 })).toBeUndefined();
    expect(pointerField(50, 50, { left: 0, top: 0, width: 100, height: 0 })).toBeUndefined();
  });

  it("ignores an unmeasured box with NaN size", () => {
    expect(pointerField(50, 50, { left: 0, top: 0, width: Number.NaN, height: 100 })).toBeUndefined();
  });
});
