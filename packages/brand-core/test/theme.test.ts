import { runInNewContext } from "node:vm";
import { Window } from "happy-dom";
import { afterEach, describe, expect, it } from "bun:test";
import {
  getTheme,
  onThemeChange,
  parseThemeMode,
  resolveTheme,
  setTheme,
  themeInitScript,
  themeRuntime,
  toggleTheme,
  type ThemeState,
} from "../src/theme";

const must = <T>(value: T | null | undefined): T => {
  if (value == null) throw new Error("Missing test value");
  return value;
};

function evaluate(script: string, win: Window, doc: unknown) {
  runInNewContext(script, {
    window: win,
    document: doc,
    MutationObserver: win.MutationObserver,
    CustomEvent: win.CustomEvent,
  });
}

type FakeMedia = {
  matches: boolean;
  listeners: (() => void)[];
  addEventListener(type: string, fn: () => void): void;
  flip(matches: boolean): void;
};

function fakeMedia(matches: boolean): FakeMedia {
  const media: FakeMedia = {
    matches,
    listeners: [],
    addEventListener: (_type, fn) => media.listeners.push(fn),
    flip(next) {
      media.matches = next;
      for (const fn of media.listeners) fn();
    },
  };
  return media;
}

const HEAD = `
  <link rel="icon" href="/favicon.svg" data-theme-favicon data-dark="/favicon.svg" data-light="/favicon-light.svg">
  <meta name="theme-color" content="#0A0A0A" data-theme-color data-dark="#0A0A0A" data-light="#FFFFFF">
`;

function boot(
  options: {
    stored?: string;
    prefersDark?: boolean;
    config?: Parameters<typeof themeInitScript>[0];
    body?: string;
  } = {},
) {
  const win = new Window({ url: "https://example.com/" });
  const doc = win.document;
  doc.write(
    `<!doctype html><html><head>${HEAD}</head><body>${options.body ?? "<button data-theme-toggle></button>"}</body></html>`,
  );
  if (options.stored !== undefined) win.localStorage.setItem(options.config?.key ?? "theme", options.stored);
  const media = fakeMedia(options.prefersDark ?? true);
  (win as unknown as { matchMedia: () => FakeMedia }).matchMedia = () => media;
  const changes: ThemeState[] = [];
  doc.addEventListener("brand:theme-change", (e) => changes.push((e as unknown as CustomEvent<ThemeState>).detail));
  const run = () => evaluate(themeInitScript(options.config), win, doc);
  run();
  const root = doc.documentElement;
  const favicon = () => must(doc.querySelector("link[data-theme-favicon]")).getAttribute("href");
  const themeColor = () => must(doc.querySelector("meta[data-theme-color]")).getAttribute("content");
  const set = (mode: string) => doc.dispatchEvent(new win.CustomEvent("brand:theme-set", { detail: { mode } }));
  return { win, doc, root, media, changes, run, favicon, themeColor, set };
}

describe("parseThemeMode / resolveTheme", () => {
  it("accepts the three modes only", () => {
    expect(parseThemeMode("dark")).toBe("dark");
    expect(parseThemeMode("system")).toBe("system");
    expect(parseThemeMode("blue")).toBeNull();
    expect(parseThemeMode(undefined)).toBeNull();
  });
  it("resolves system from the preference", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
  });
});

describe("themeInitScript", () => {
  it("is self-contained ES2017 with no bundler helpers", () => {
    const script = themeInitScript();
    expect(script).not.toMatch(/__name\(|__publicField|__spread|__defProp/);
    expect(script).not.toMatch(/\?\.|\?\?/);
    expect(script).not.toMatch(/catch\s*\{/);
    expect(script).toContain('{"key":"theme","fallback":"dark"}');
  });
  it("emits the same text on every call, so server and client markup match", () => {
    const script = themeInitScript();
    expect(script.startsWith("(function themeRuntime(config) {")).toBe(true);
    expect(script.endsWith('})({"key":"theme","fallback":"dark"});')).toBe(true);
    expect(themeInitScript()).toBe(script);
    expect(themeInitScript({ key: "theme", fallback: "dark" })).toBe(script);
    expect(themeRuntime.length).toBe(1);
  });
  it("runs as a plain script on a fresh window", () => {
    const win = new Window({ url: "https://example.com/" });
    win.document.write("<!doctype html><html><head></head><body></body></html>");
    evaluate(themeInitScript(), win, win.document);
    expect(win.document.documentElement.classList.contains("dark")).toBe(true);
    expect(win.document.documentElement.getAttribute("data-theme-mode")).toBe("dark");
  });
  it("escapes < in the config", () => {
    expect(themeInitScript({ key: "</script>" })).toContain('"\\u003c/script>"');
    expect(themeInitScript({ key: "</script>" })).not.toContain("</script>");
  });
  it("falls back to dark for an invalid fallback", () => {
    expect(themeInitScript({ fallback: "blue" as never })).toContain('"fallback":"dark"');
  });
});

describe("theme runtime", () => {
  it("paints the fallback when nothing is stored", () => {
    const t = boot();
    expect(t.root.classList.contains("dark")).toBe(true);
    expect(t.root.style.colorScheme).toBe("dark");
    expect(t.root.getAttribute("data-theme-mode")).toBe("dark");
    expect(t.favicon()).toBe("/favicon.svg");
    expect(t.themeColor()).toBe("#0A0A0A");
    expect(must(t.doc.querySelector("[data-theme-toggle]")).getAttribute("aria-pressed")).toBe("true");
    expect(t.changes.at(-1)).toEqual({ mode: "dark", resolved: "dark" });
  });

  it("reads a stored mode and ignores junk", () => {
    expect(boot({ stored: "light" }).root.classList.contains("dark")).toBe(false);
    expect(boot({ stored: "nonsense" }).root.getAttribute("data-theme-mode")).toBe("dark");
    expect(boot({ stored: "nonsense", config: { fallback: "light" } }).root.getAttribute("data-theme-mode")).toBe(
      "light",
    );
  });

  it("only touches the dark class on <html>", () => {
    const win = new Window({ url: "https://example.com/" });
    win.document.write('<!doctype html><html class="font-sans light-ish"><head></head><body></body></html>');
    win.localStorage.setItem("theme", "light");
    evaluate(themeInitScript(), win, win.document);
    expect(win.document.documentElement.className).toBe("font-sans light-ish");
  });

  it("applies, persists and announces brand:theme-set", () => {
    const t = boot();
    t.set("light");
    expect(t.root.classList.contains("dark")).toBe(false);
    expect(t.root.style.colorScheme).toBe("light");
    expect(t.win.localStorage.getItem("theme")).toBe("light");
    expect(t.favicon()).toBe("/favicon-light.svg");
    expect(t.themeColor()).toBe("#FFFFFF");
    expect(must(t.doc.querySelector("[data-theme-toggle]")).getAttribute("aria-pressed")).toBe("false");
    expect(t.changes.at(-1)).toEqual({ mode: "light", resolved: "light" });
    t.set("purple");
    expect(t.win.localStorage.getItem("theme")).toBe("light");
  });

  it("uses a custom storage key", () => {
    const t = boot({ config: { key: "site-theme" }, stored: "light" });
    expect(t.root.classList.contains("dark")).toBe(false);
    t.set("system");
    expect(t.win.localStorage.getItem("site-theme")).toBe("system");
    expect(t.win.localStorage.getItem("theme")).toBeNull();
  });

  it("resolves system and follows preference changes", () => {
    const t = boot({ stored: "system", prefersDark: false });
    expect(t.root.getAttribute("data-theme-mode")).toBe("system");
    expect(t.root.classList.contains("dark")).toBe(false);
    t.media.flip(true);
    expect(t.root.classList.contains("dark")).toBe(true);
    expect(t.changes.at(-1)).toEqual({ mode: "system", resolved: "dark" });
    t.set("light");
    const before = t.changes.length;
    t.media.flip(false);
    t.media.flip(true);
    expect(t.changes.length).toBe(before);
    expect(t.root.classList.contains("dark")).toBe(false);
  });

  it("installs once per window", () => {
    const t = boot();
    const runtime = (t.win as unknown as { __brandTheme: unknown }).__brandTheme;
    t.run();
    expect((t.win as unknown as { __brandTheme: unknown }).__brandTheme).toBe(runtime);
    const before = t.changes.length;
    t.set("light");
    expect(t.changes.length).toBe(before + 1);
  });

  it("paints the incoming document on astro:before-swap", () => {
    const t = boot({ stored: "light" });
    const next = new t.win.DOMParser().parseFromString(
      `<!doctype html><html class="dark"><head>${HEAD}</head><body><button data-theme-toggle></button></body></html>`,
      "text/html",
    );
    const event = new t.win.Event("astro:before-swap") as unknown as Event & { newDocument: unknown };
    event.newDocument = next;
    t.doc.dispatchEvent(event as never);
    const root = next.documentElement;
    expect(root.classList.contains("dark")).toBe(false);
    expect(root.getAttribute("data-theme-mode")).toBe("light");
    expect(root.style.colorScheme).toBe("light");
    expect(must(next.querySelector("link[data-theme-favicon]")).getAttribute("href")).toBe("/favicon-light.svg");
    expect(must(next.querySelector("meta[data-theme-color]")).getAttribute("content")).toBe("#FFFFFF");
    expect(must(next.querySelector("[data-theme-toggle]")).getAttribute("aria-pressed")).toBe("false");
  });

  it("repaints and announces on astro:after-swap", () => {
    const t = boot({ stored: "light" });
    t.root.classList.add("dark");
    const before = t.changes.length;
    t.doc.dispatchEvent(new t.win.Event("astro:after-swap"));
    expect(t.root.classList.contains("dark")).toBe(false);
    expect(t.changes.length).toBe(before + 1);
  });

  it("paints head tags added after the script ran", async () => {
    const t = boot({ stored: "light" });
    const meta = t.doc.createElement("meta");
    meta.setAttribute("name", "theme-color");
    meta.setAttribute("data-theme-color", "");
    meta.setAttribute("data-dark", "#111111");
    meta.setAttribute("data-light", "#EEEEEE");
    meta.setAttribute("content", "#111111");
    t.doc.head.appendChild(meta);
    await new Promise((r) => setTimeout(r, 10));
    expect(meta.getAttribute("content")).toBe("#EEEEEE");
  });

  it("syncs from other tabs through the storage event", () => {
    const t = boot();
    t.win.localStorage.setItem("theme", "light");
    t.win.dispatchEvent(new t.win.StorageEvent("storage", { key: "theme", newValue: "light" }));
    expect(t.root.classList.contains("dark")).toBe(false);
    t.win.dispatchEvent(new t.win.StorageEvent("storage", { key: "other", newValue: "dark" }));
    expect(t.root.classList.contains("dark")).toBe(false);
    t.win.localStorage.clear();
    t.win.dispatchEvent(new t.win.StorageEvent("storage", { key: undefined, newValue: undefined }));
    expect(t.root.classList.contains("dark")).toBe(true);
  });

  it("follows what is stored now, not a late storage event's value", () => {
    const t = boot();
    t.set("light");
    t.win.dispatchEvent(new t.win.StorageEvent("storage", { key: "theme", oldValue: undefined, newValue: "dark" }));
    expect(t.root.classList.contains("dark")).toBe(false);
    expect(t.root.getAttribute("data-theme-mode")).toBe("light");
  });

  it("re-reads storage when restored from the back-forward cache", () => {
    const t = boot();
    t.win.localStorage.setItem("theme", "light");
    const event = new t.win.Event("pageshow") as unknown as { persisted: boolean };
    Object.defineProperty(event, "persisted", { value: true });
    t.win.dispatchEvent(event as never);
    expect(t.root.classList.contains("dark")).toBe(false);
  });

  it("survives blocked storage", () => {
    const win = new Window({ url: "https://example.com/" });
    win.document.write("<!doctype html><html><head></head><body></body></html>");
    Object.defineProperty(win, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    });
    expect(() => evaluate(themeInitScript({ fallback: "light" }), win, win.document)).not.toThrow();
    expect(win.document.documentElement.getAttribute("data-theme-mode")).toBe("light");
    win.document.dispatchEvent(new win.CustomEvent("brand:theme-set", { detail: { mode: "dark" } }));
    expect(win.document.documentElement.classList.contains("dark")).toBe(true);
  });
});

describe("getTheme / setTheme / toggleTheme / onThemeChange", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("drives the runtime on the current page", () => {
    evaluate(themeInitScript(), window as unknown as Window, document);
    const seen: ThemeState[] = [];
    const off = onThemeChange((s) => seen.push(s));
    setTheme("light");
    expect(getTheme()).toEqual({ mode: "light", resolved: "light" });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("light");
    expect(toggleTheme()).toBe("dark");
    expect(getTheme().resolved).toBe("dark");
    expect(seen.map((s) => s.mode)).toEqual(["light", "dark"]);
    off();
    setTheme("light");
    expect(seen.length).toBe(2);
  });
});
