import { stubGlobal, unstubAllGlobals } from "./globals.js";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { dotAt, mountDotField } from "../src/motion/dot-field";
import { heatLevel, mountHeatField } from "../src/motion/heat-field";

type Listener = (e: { clientX: number; clientY: number }) => void;

const finite = (values: unknown[]) => values.every((v) => typeof v === "number" && Number.isFinite(v));

describe("dot field pointer", () => {
  it("keeps every dot finite when the pointer sits on it", () => {
    const dot = dotAt(100, 100, 100, 100, 140);
    expect(finite([dot.x, dot.y, dot.radius, dot.alpha, dot.k])).toBe(true);
    expect(dot.k).toBe(1);
  });

  it("leaves dots outside the reach where they are", () => {
    const dot = dotAt(300, 100, 100, 100, 140);
    expect(dot).toMatchObject({ x: 300, y: 100, k: 0, hot: false });
  });
});

describe("heat field pointer", () => {
  it("stays finite at the top and bottom edge of a single-row field", () => {
    expect(Number.isFinite(heatLevel(0, 0, 1))).toBe(true);
    expect(Number.isFinite(heatLevel(1, 1, 1))).toBe(true);
  });
});

describe("field mounts on zero-size and normal-size hosts", () => {
  let listeners: Listener[];
  let frames: Map<number, (now: number) => void>;
  let nextFrame: number;

  const box = (width: number, height: number) => ({ left: 0, top: 0, width, height, right: width, bottom: height });

  const context = () => {
    const arcs: unknown[][] = [];
    const rects: unknown[][] = [];
    const ctx = {
      arcs,
      rects,
      clearRect() {},
      beginPath() {},
      fill() {},
      arc: (...args: unknown[]) => arcs.push(args),
      fillRect: (...args: unknown[]) => rects.push(args),
      setTransform() {},
      globalAlpha: 1,
      fillStyle: "",
    };
    return ctx;
  };

  const flush = () => {
    const pending = [...frames.values()];
    frames.clear();
    for (const run of pending) run(16);
  };

  const pointer = (clientX: number, clientY: number) => listeners.forEach((fn) => fn({ clientX, clientY }));

  beforeEach(() => {
    listeners = [];
    frames = new Map();
    nextFrame = 0;
    stubGlobal("window", {
      devicePixelRatio: 1,
      addEventListener: (type: string, fn: Listener) => type === "pointermove" && listeners.push(fn),
      removeEventListener() {},
    });
    stubGlobal("document", Object.assign(new EventTarget(), { hidden: false, documentElement: {} }));
    stubGlobal("matchMedia", () => ({ matches: false }));
    stubGlobal("getComputedStyle", () => ({ color: "rgb(0, 0, 0)", getPropertyValue: () => "" }));
    stubGlobal("performance", { now: () => 0 });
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
        observe() {}
        disconnect() {}
      },
    );
    stubGlobal(
      "MutationObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => unstubAllGlobals());

  it("draws only finite dots on a zero-size host, even with the pointer over it", () => {
    const host = { getBoundingClientRect: () => box(0, 0) } as unknown as HTMLElement;
    const ctx = context();
    const canvas = { getContext: () => ctx, getBoundingClientRect: () => box(0, 0) } as unknown as HTMLCanvasElement;
    const off = mountDotField(host, canvas);
    pointer(0, 0);
    flush();
    expect(ctx.arcs.every((args) => finite(args))).toBe(true);
    off();
  });

  it("draws finite dots on a normal-size host with the pointer on a dot", () => {
    const host = { getBoundingClientRect: () => box(200, 100) } as unknown as HTMLElement;
    const ctx = context();
    const canvas = {
      getContext: () => ctx,
      getBoundingClientRect: () => box(200, 100),
      width: 0,
      height: 0,
    } as unknown as HTMLCanvasElement;
    const off = mountDotField(host, canvas);
    pointer(11, 11);
    flush();
    expect(ctx.arcs.length).toBeGreaterThan(0);
    expect(ctx.arcs.every((args) => finite(args))).toBe(true);
    off();
  });

  it("draws only finite cells on a zero-size heat canvas", () => {
    const ctx = context();
    const canvas = {
      width: 0,
      height: 0,
      clientWidth: 0,
      clientHeight: 0,
      getContext: () => ctx,
      getBoundingClientRect: () => box(0, 0),
    } as unknown as HTMLCanvasElement;
    const el = {} as Element;
    const off = mountHeatField(canvas, { base: el, hot: el });
    pointer(0, 0);
    flush();
    expect(ctx.rects.every((args) => finite(args))).toBe(true);
    off();
  });

  it("draws finite cells on a normal-size heat canvas with the pointer over it", () => {
    const ctx = context();
    const canvas = {
      width: 0,
      height: 0,
      clientWidth: 200,
      clientHeight: 100,
      getContext: () => ctx,
      getBoundingClientRect: () => box(200, 100),
    } as unknown as HTMLCanvasElement;
    const el = {} as Element;
    const off = mountHeatField(canvas, { base: el, hot: el });
    pointer(100, 50);
    flush();
    expect(ctx.rects.length).toBeGreaterThan(0);
    expect(ctx.rects.every((args) => finite(args))).toBe(true);
    off();
  });
});
