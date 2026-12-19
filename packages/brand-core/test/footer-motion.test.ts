import { stubGlobal, unstubAllGlobals } from "./globals.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { bayer8, mix, mountCanvas } from "../src/motion/canvas";
import { ditherBlock } from "../src/motion/dither-name";
import { heatLevel } from "../src/motion/heat-field";
import { pixelPitch } from "../src/motion/pixel-name";
import { voxelSpan } from "../src/motion/voxel-field";
import { glowMask } from "../src/motion/wash-glow";

describe("canvas helpers", () => {
  it("orders the 8×8 dither once through, between 0 and 1", () => {
    const all = Array.from({ length: 64 }, (_, i) => bayer8(i % 8, Math.floor(i / 8)));
    expect(new Set(all).size).toBe(64);
    expect(Math.min(...all)).toBeCloseTo(0.5 / 64);
    expect(Math.max(...all)).toBeCloseTo(63.5 / 64);
    expect(bayer8(8, 9)).toBe(bayer8(0, 1));
  });

  it("mixes two colors", () => {
    expect(mix([0, 0, 0], [200, 100, 50], 0.5)).toEqual([100, 50, 25]);
  });
});

describe("pixel name", () => {
  it("fits cols cells across, held between the smallest and largest cell", () => {
    expect(pixelPitch(1260, 9, 5, 140)).toBe(9);
    expect(pixelPitch(352, 9, 5, 140)).toBe(5);
    expect(pixelPitch(2000, 14, 6, 90)).toBe(14);
    expect(pixelPitch(900, 14, 6, 90)).toBe(10);
  });
});

describe("dither name", () => {
  it("shrinks the block on narrow boxes, never below 2", () => {
    expect(ditherBlock(1232, 6)).toBe(6);
    expect(ditherBlock(840, 6)).toBe(4);
    expect(ditherBlock(200, 6)).toBe(2);
  });
});

describe("heat field", () => {
  it("rises from nothing at the top to above full at the bottom", () => {
    expect(heatLevel(0.3, 0, 0)).toBe(0);
    expect(heatLevel(0.3, 1, 0)).toBeGreaterThan(0.7);
    expect(heatLevel(0.3, 0.5, 2)).toBeLessThan(heatLevel(0.3, 1, 2));
  });
});

describe("voxel field", () => {
  it("covers the box with a margin of columns", () => {
    expect(voxelSpan(1280, 420, 22)).toBe(Math.ceil(((420 + 320) / 11 + 1280 / 44) / 2) + 8);
    expect(voxelSpan(400, 600, 22)).toBeGreaterThan(voxelSpan(400, 300, 22));
  });
});

describe("wash glow", () => {
  it("masks a soft circle at the cursor", () => {
    expect(glowMask(10, 20, 320)).toBe(
      "radial-gradient(circle 320px at 10px 20px, black 0%, rgb(0 0 0 / 0.5) 45%, transparent 100%)",
    );
  });
});

describe("canvas loop", () => {
  let frames: Map<number, (now: number) => void>;
  let nextFrame: number;
  let intersect: (entries: { isIntersecting: boolean }[]) => void;
  let doc: EventTarget & { hidden: boolean };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({ setTransform() {} }),
    getBoundingClientRect: () => ({ width: 100, height: 50 }),
  } as unknown as HTMLCanvasElement;

  const tick = (now: number) => {
    const pending = [...frames.values()];
    frames.clear();
    for (const run of pending) run(now);
  };

  beforeEach(() => {
    frames = new Map();
    nextFrame = 0;
    doc = Object.assign(new EventTarget(), { hidden: false });
    stubGlobal("document", doc);
    stubGlobal("requestAnimationFrame", (run: (now: number) => void) => {
      nextFrame++;
      frames.set(nextFrame, run);
      return nextFrame;
    });
    stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
    stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: typeof intersect) {
          intersect = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => unstubAllGlobals());

  it("requests no frame while the canvas is off-screen and resumes without a jump", () => {
    const draw = vi.fn();
    const mounted = mountCanvas(canvas, { animate: true, draw, dpr: 1 });
    tick(1000);
    tick(1016);
    expect(draw).toHaveBeenCalledTimes(2);
    intersect([{ isIntersecting: false }]);
    expect(frames.size).toBe(0);
    tick(5000);
    expect(draw).toHaveBeenCalledTimes(2);
    intersect([{ isIntersecting: true }]);
    expect(frames.size).toBe(1);
    tick(9000);
    expect(draw).toHaveBeenCalledTimes(3);
    expect(draw.mock.lastCall?.[0].dt).toBeCloseTo(0.016);
    mounted.destroy();
    expect(frames.size).toBe(0);
  });

  it("requests no frame while the tab is hidden, and stops listening once destroyed", () => {
    const draw = vi.fn();
    const mounted = mountCanvas(canvas, { animate: true, draw, dpr: 1 });
    doc.hidden = true;
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(frames.size).toBe(0);
    doc.hidden = false;
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(frames.size).toBe(1);
    mounted.destroy();
    expect(frames.size).toBe(0);
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(frames.size).toBe(0);
  });

  it("draws a still canvas once and never loops", () => {
    const draw = vi.fn();
    const mounted = mountCanvas(canvas, { animate: false, draw, dpr: 1 });
    expect(mounted.still).toBe(true);
    expect(draw).toHaveBeenCalledTimes(1);
    intersect([{ isIntersecting: true }]);
    expect(frames.size).toBe(0);
    mounted.destroy();
  });
});
