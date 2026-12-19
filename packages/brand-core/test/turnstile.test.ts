import { stubGlobal, unstubAllGlobals } from "./globals.js";
import { afterEach, describe, expect, it } from "bun:test";
import { readTurnstileApi } from "../src/turnstile";

describe("readTurnstileApi", () => {
  afterEach(() => {
    unstubAllGlobals();
  });

  it("returns undefined without a window", () => {
    expect(readTurnstileApi()).toBeUndefined();
  });

  it("returns undefined when window.turnstile is missing", () => {
    stubGlobal("window", {});
    expect(readTurnstileApi()).toBeUndefined();
  });

  it("returns undefined when window.turnstile is an element without render", () => {
    stubGlobal("window", { turnstile: { tagName: "DIV", reset: () => {} } });
    expect(readTurnstileApi()).toBeUndefined();
  });

  it("returns the API object when render is a function", () => {
    const api = { render: () => "wid-1", reset: () => {}, remove: () => {} };
    stubGlobal("window", { turnstile: api });
    expect(readTurnstileApi()).toBe(api);
  });
});
