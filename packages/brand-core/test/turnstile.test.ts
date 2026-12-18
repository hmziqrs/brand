import { afterEach, describe, expect, it, vi } from "vitest";
import { readTurnstileApi } from "../src/turnstile";

describe("readTurnstileApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns undefined without a window", () => {
    expect(readTurnstileApi()).toBeUndefined();
  });

  it("returns undefined when window.turnstile is missing", () => {
    vi.stubGlobal("window", {});
    expect(readTurnstileApi()).toBeUndefined();
  });

  it("returns undefined when window.turnstile is an element without render", () => {
    vi.stubGlobal("window", { turnstile: { tagName: "DIV", reset: () => {} } });
    expect(readTurnstileApi()).toBeUndefined();
  });

  it("returns the API object when render is a function", () => {
    const api = { render: () => "wid-1", reset: () => {}, remove: () => {} };
    vi.stubGlobal("window", { turnstile: api });
    expect(readTurnstileApi()).toBe(api);
  });
});
