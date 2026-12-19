import { stubGlobal, unstubAllGlobals } from "./globals.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { CONSENT_EVENT, CONSENT_KEY, onConsent, readConsent, writeConsent } from "../src/consent";

class MemoryStorage {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

let fake: EventTarget & { localStorage: MemoryStorage };

beforeEach(() => {
  fake = Object.assign(new EventTarget(), { localStorage: new MemoryStorage() });
  stubGlobal("window", fake);
});

afterEach(() => {
  unstubAllGlobals();
});

describe("consent", () => {
  it("is null before the visitor chooses, and ignores junk", () => {
    expect(readConsent()).toBeNull();
    fake.localStorage.setItem(CONSENT_KEY, "not json");
    expect(readConsent()).toBeNull();
    fake.localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: true, junk: "yes" }));
    expect(readConsent()).toEqual({ analytics: true });
  });

  it("saves choices and dispatches consent:change", () => {
    const heard: unknown[] = [];
    fake.addEventListener(CONSENT_EVENT, (e) => heard.push((e as CustomEvent).detail));
    writeConsent({ analytics: false });
    expect(readConsent()).toEqual({ analytics: false });
    expect(heard).toEqual([{ key: CONSENT_KEY, choices: { analytics: false } }]);
  });

  it("runs a kind's script now when it is allowed, or once when it becomes allowed", () => {
    const now = vi.fn();
    writeConsent({ analytics: true });
    onConsent("analytics", now);
    expect(now).toHaveBeenCalledTimes(1);

    fake.localStorage.map.clear();
    const later = vi.fn();
    onConsent("analytics", later);
    expect(later).not.toHaveBeenCalled();
    writeConsent({ analytics: false });
    expect(later).not.toHaveBeenCalled();
    writeConsent({ analytics: true });
    writeConsent({ analytics: true });
    expect(later).toHaveBeenCalledTimes(1);
  });

  it("stops waiting when asked, and keeps keys apart", () => {
    const run = vi.fn();
    const stop = onConsent("ads", run);
    writeConsent({ ads: true }, "other-key");
    expect(run).not.toHaveBeenCalled();
    stop();
    writeConsent({ ads: true });
    expect(run).not.toHaveBeenCalled();
  });

  it("does not run on a grant that a later write in the same dispatch took back", () => {
    const first = vi.fn(() => writeConsent({ analytics: false }));
    const second = vi.fn();
    onConsent("analytics", first);
    onConsent("analytics", second);
    writeConsent({ analytics: true });
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    writeConsent({ analytics: true });
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("does nothing off the browser", () => {
    unstubAllGlobals();
    expect(readConsent()).toBeNull();
    expect(() => writeConsent({ a: true })).not.toThrow();
    const run = vi.fn();
    onConsent("a", run)();
    expect(run).not.toHaveBeenCalled();
  });
});
