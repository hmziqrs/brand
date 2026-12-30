import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mountShaderMaterial, type ShaderMountLabels } from "../src/shaders/mount";
import { fakeCanvasContext, installFakeGpu, type FakeGpu } from "./fake-gpu.js";
import { stubGlobal, unstubAllGlobals } from "./globals.js";

const SLOW_START_MS = 8000;
const labels: ShaderMountLabels = {
  play: "play",
  pause: "pause",
  playLabel: "Play",
  pauseLabel: "Pause",
  waiting: "waiting",
  starting: "starting",
  slow: "slow",
  ready: "ready",
  staticImage: "static image",
  posterFailed: "poster failed",
  gpuUnavailable: "gpu unavailable",
  invalidRecipe: "invalid recipe",
};

const disposers: (() => void)[] = [];
let gpu: FakeGpu;
let clock: ReturnType<typeof installClock>;
let resized: () => void;
let frames: (() => void)[];

function installClock() {
  let now = 0;
  let nextId = 0;
  const timers = new Map<number, { due: number; run: () => void }>();
  stubGlobal("setTimeout", (run: () => void, delay = 0) => {
    nextId += 1;
    timers.set(nextId, { due: now + delay, run });
    return nextId;
  });
  stubGlobal("clearTimeout", (id: number) => timers.delete(id));
  return {
    advance(ms: number) {
      now += ms;
      for (const [id, timer] of timers) {
        if (timer.due > now) continue;
        timers.delete(id);
        timer.run();
      }
    },
  };
}

async function until(done: () => boolean) {
  for (let tries = 0; tries < 200; tries++) {
    if (done()) return;
    await Bun.sleep(1);
  }
  throw new Error("The expected state never arrived.");
}

const settle = () => Bun.sleep(20);

function mount(overrides: Partial<ShaderMountLabels> = {}) {
  const root = document.createElement("div");
  Object.assign(root.dataset, { rendering: "live", loading: "eager", preset: "copper-sweep", animated: "false" });
  root.innerHTML =
    '<img data-shader-poster><canvas data-shader-canvas style="visibility:hidden"></canvas><span data-shader-static hidden></span>';
  document.body.append(root);
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  const image = root.querySelector("img") as HTMLImageElement;
  Object.defineProperty(canvas, "getContext", { value: fakeCanvasContext });
  const log: string[] = [];
  const drawsWhenReady: number[] = [];
  const dispose = mountShaderMaterial(root, {
    labels: { ...labels, ...overrides },
    onStatus: (status, message) => {
      log.push(`${status}: ${message}`);
      if (status === "ready") drawsWhenReady.push(gpu.devices.at(-1)?.draws ?? 0);
    },
  });
  disposers.push(dispose);
  return { root, canvas, image, log, drawsWhenReady, dispose };
}

const count = (log: string[], entry: string) => log.filter((line) => line === entry).length;

beforeEach(() => {
  stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: false }));
  frames = [];
  stubGlobal("requestAnimationFrame", (run: () => void) => frames.push(run));
  stubGlobal("cancelAnimationFrame", () => {});
  stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  stubGlobal(
    "ResizeObserver",
    class {
      constructor(run: () => void) {
        resized = run;
      }
      observe() {}
      disconnect() {}
    },
  );
  gpu = installFakeGpu();
  clock = installClock();
});

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.innerHTML = "";
  unstubAllGlobals();
});

describe("a live shader that loses its GPU", () => {
  it("starts again once after a loss that follows ready, then keeps the poster", async () => {
    const { root, canvas, image, log } = mount();
    await until(() => count(log, "ready: ready") === 1);
    gpu.devices[0]?.lose("GPU process crashed");
    await until(() => count(log, "ready: ready") === 2);
    expect(log).toEqual(["loading: waiting", "loading: starting", "ready: ready", "loading: starting", "ready: ready"]);
    expect(canvas.style.visibility).toBe("visible");
    expect(image.hidden).toBe(true);

    gpu.devices[1]?.lose("GPU process crashed again");
    await until(() => root.dataset.status === "fallback");
    await settle();
    expect(gpu.devices).toHaveLength(2);
    expect(log.at(-1)).toBe("fallback: gpu unavailable");
    expect(canvas.style.visibility).toBe("hidden");
    expect(image.hidden).toBe(false);
  });

  it("does not start again when the first start fails", async () => {
    gpu.hasAdapter = false;
    const { log } = mount();
    await until(() => log.at(-1)?.startsWith("fallback") ?? false);
    await settle();
    expect(log).toEqual(["loading: waiting", "loading: starting", "fallback: gpu unavailable"]);
  });

  it("does not start again after it is unmounted", async () => {
    const { log, dispose } = mount();
    await until(() => count(log, "ready: ready") === 1);
    dispose();
    gpu.devices[0]?.lose("GPU process crashed");
    await settle();
    expect(gpu.devices).toHaveLength(1);
    expect(log.at(-1)).toBe("ready: ready");
  });

  it("never reports ready when the device is lost while the pipeline builds", async () => {
    const pipeline = Promise.withResolvers<void>();
    gpu.prepare = (device) => {
      device.pipelineGate = pipeline.promise;
    };
    const { root, canvas, image, log } = mount();
    await until(() => gpu.devices.length === 1);
    gpu.devices[0]?.lose("lost while starting");
    pipeline.resolve();
    await until(() => root.dataset.status !== "loading");
    await settle();
    expect(log.at(-1)).toBe("fallback: gpu unavailable");
    expect(log).not.toContain("ready: ready");
    expect(canvas.style.visibility).toBe("hidden");
    expect(image.hidden).toBe(false);
    expect(root.dataset.imageCause).toContain("lost while starting");
  });

  it("never reports ready when the device is lost on the first frame", async () => {
    gpu.prepare = (device) => {
      device.onDraw = () => device.lose("lost on the first frame");
    };
    const { root, log } = mount();
    await until(() => root.dataset.status !== "loading");
    await settle();
    expect(log).not.toContain("ready: ready");
    expect(log.at(-1)).toBe("fallback: gpu unavailable");
  });
});

describe("a live shader that fails", () => {
  it("keeps the poster and shows visitors no author badge or play button", async () => {
    gpu.hasAdapter = false;
    const { root, image } = mount();
    root.insertAdjacentHTML("beforeend", "<button data-shader-pause hidden></button>");
    await until(() => root.dataset.status === "fallback");
    expect(image.hidden).toBe(false);
    expect(root.querySelector<HTMLElement>("[data-shader-static]")?.hidden).toBe(true);
    expect(root.querySelector<HTMLButtonElement>("[data-shader-pause]")?.hidden).toBe(true);
  });

  it("shows the label and keeps the raw error for debugging", async () => {
    gpu.hasAdapter = false;
    const { root } = mount();
    const events: unknown[] = [];
    root.addEventListener("shader:status", (event) => events.push((event as CustomEvent).detail));
    await until(() => root.dataset.status === "fallback");
    expect(root.dataset.imageMessage).toBe("gpu unavailable");
    expect(root.querySelector<HTMLElement>("[data-shader-static]")?.title).toBe("gpu unavailable");
    expect(root.dataset.imageCause).toContain("No GPU adapter");
    expect(events.at(-1)).toMatchObject({ status: "fallback", cause: expect.stringContaining("No GPU adapter") });
  });
});

describe("a live shader that starts slowly", () => {
  it("says so after eight seconds and keeps waiting", async () => {
    const adapter = Promise.withResolvers<void>();
    gpu.adapterGate = adapter.promise;
    const { log } = mount();
    await settle();
    clock.advance(SLOW_START_MS - 1);
    expect(log.at(-1)).toBe("loading: starting");
    clock.advance(1);
    expect(log.at(-1)).toBe("loading: slow");
    clock.advance(SLOW_START_MS * 10);
    expect(log.at(-1)).toBe("loading: slow");
    adapter.resolve();
    await until(() => log.at(-1) === "ready: ready");
  });

  it("keeps the starting message when no slow label is given", async () => {
    gpu.adapterGate = Promise.withResolvers<void>().promise;
    const { log } = mount({ slow: undefined });
    await settle();
    clock.advance(SLOW_START_MS);
    expect(new Set(log)).toEqual(new Set(["loading: waiting", "loading: starting"]));
  });

  it("stays quiet after it is ready, failed or unmounted", async () => {
    const ready = mount();
    await until(() => ready.log.at(-1) === "ready: ready");
    gpu.hasAdapter = false;
    const failed = mount();
    await until(() => failed.log.at(-1)?.startsWith("fallback") ?? false);
    gpu.adapterGate = Promise.withResolvers<void>().promise;
    const unmounted = mount();
    await settle();
    unmounted.dispose();
    clock.advance(SLOW_START_MS);
    for (const { log } of [ready, failed, unmounted]) expect(log).not.toContain("loading: slow");
  });
});

describe("the first frame of a live shader", () => {
  it("is drawn before the poster is hidden", async () => {
    const { log, drawsWhenReady } = mount();
    await until(() => log.at(-1) === "ready: ready");
    expect(drawsWhenReady).toEqual([1]);
  });

  it("is followed by a frame with any change made while it was starting", async () => {
    const { log } = mount();
    await until(() => log.at(-1) === "ready: ready");
    for (const run of frames.splice(0)) run();
    expect(gpu.devices[0]?.draws).toBe(2);
  });

  it("is not cleared by a resize that keeps the size", async () => {
    const { canvas, log } = mount();
    await until(() => log.at(-1) === "ready: ready");
    const writes: string[] = [];
    for (const side of ["width", "height"] as const) {
      const value = canvas[side];
      Object.defineProperty(canvas, side, { get: () => value, set: () => writes.push(side) });
    }
    resized();
    expect(writes).toEqual([]);
  });
});
