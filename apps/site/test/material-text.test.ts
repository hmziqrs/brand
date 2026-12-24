import { afterAll, beforeAll, expect, mock, test } from "bun:test";
import type { LiveShaderOptions } from "@hmziqrs/brand-core/shaders/mount";

const starts: LiveShaderOptions[] = [];
void mock.module("@hmziqrs/brand-core/shaders/mount", () => ({
  startLiveShader: (live: LiveShaderOptions) => starts.push(live),
}));
const { mountMaterialText } = await import("#src/lib/material-text/material-text.ts");

const getContext = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "getContext");
let show: () => void;

class ShownObserver {
  constructor(run: (entries: { isIntersecting: boolean }[]) => void) {
    show = () => run([{ isIntersecting: true }]);
  }
  observe() {}
  disconnect() {}
}

beforeAll(() => {
  Object.defineProperty(globalThis, "IntersectionObserver", { value: ShownObserver, configurable: true });
  Object.defineProperty(document, "fonts", {
    value: Object.assign(new EventTarget(), { ready: Promise.resolve() }),
    configurable: true,
  });
  Object.defineProperty(HTMLCanvasElement.prototype, "getContext", { value: () => ({}), configurable: true });
});

afterAll(() => {
  if (getContext) Object.defineProperty(HTMLCanvasElement.prototype, "getContext", getContext);
});

function fakeHandle() {
  const updates: unknown[] = [];
  return {
    updates,
    update: (next: unknown) => updates.push(next),
    png: () => Promise.resolve(new Blob()),
    dispose() {},
  };
}

test("material text follows its live shader through a slow start, a restart and a failure", () => {
  const root = document.createElement("span");
  root.innerHTML =
    '<span class="material-text-label"></span><span class="material-text-surface"><canvas></canvas></span>';
  document.body.append(root);
  const messages: string[] = [];
  root.addEventListener("material-text:status", (event) =>
    messages.push((event as CustomEvent<{ message: string }>).detail.message),
  );
  const dispose = mountMaterialText(root);
  show();
  show();
  expect(starts).toHaveLength(1);
  const [live] = starts;
  if (!live) throw new Error("The live shader never started.");

  live.onLoading(false);
  live.onLoading(true);
  expect(root.dataset.status).toBe("loading");
  expect(messages.at(-1)).toContain("taking longer than usual");

  const first = fakeHandle();
  live.onReady(first);
  expect(root.dataset.status).toBe("ready");
  expect(first.updates).toHaveLength(1);

  live.onLoading(false, "GPU connection lost");
  expect(root.dataset.status).toBe("loading");
  show();
  expect(first.updates).toHaveLength(1);

  live.onFailure("GPU connection lost");
  expect(root.dataset.status).toBe("fallback");
  expect(root.dataset.cause).toBe("GPU connection lost");
  expect(messages.at(-1)).toBe("Live renderer unavailable. Showing one continuous poster.");
  dispose();
});
