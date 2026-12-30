import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { BRAND_EVENTS } from "@hmziqrs/brand-core/events";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { corePlugins } from "../integration/markdown.ts";
import { kitWord } from "@hmziqrs/brand-core/i18n/words";
import arCommon from "../../brand-core/messages/common/ar.json";
import { mountPiece } from "./mount.ts";
import { startRenderer, type Renderer } from "./render.ts";

type Hit = { data(): Promise<{ url: string; excerpt: string; meta: Record<string, string> }> };
type Pending = { resolve(titles: string[]): void; reject(error: Error): void };

const searches = new Map<string, Pending>();
const hit = (title: string): Hit => ({
  data: () => Promise.resolve({ url: `/docs/${title}/`, excerpt: title, meta: { title } }),
});

await mock.module("docs-search-index", () => ({
  search: (query: string) =>
    new Promise((resolve, reject) => {
      searches.set(query, { resolve: (titles) => resolve({ results: titles.map(hit) }), reject });
    }),
}));

let renderer: Renderer;
let assign: ReturnType<typeof spyOn>;
let rects: ReturnType<typeof spyOn>;

const isHidden = (el: Element) => el.closest("[hidden], [data-docs-page-body].hidden") !== null;
const find = <E extends HTMLElement = HTMLElement>(selector: string): E => {
  const el = document.querySelector<E>(selector);
  if (!el) throw new Error(`nothing matches ${selector}`);
  return el;
};
const settle = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const press = (el: HTMLElement, init: KeyboardEventInit) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init }));
const click = (el: HTMLElement, init: MouseEventInit = {}) =>
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));

function expectImeSafe(input: HTMLElement, href: string) {
  press(input, { isComposing: true });
  press(input, { keyCode: 229 });
  expect(assign).not.toHaveBeenCalled();
  press(input, {});
  expect(assign).toHaveBeenCalledWith(href);
}

beforeAll(async () => {
  renderer = await startRenderer();
});
afterAll(() => renderer.close());

beforeEach(() => {
  searches.clear();
  assign = spyOn(window.location, "assign").mockImplementation(() => {});
  rects = spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
    return (isHidden(this) ? [] : [{}]) as unknown as DOMRectList;
  });
});
afterEach(() => {
  assign.mockRestore();
  rects.mockRestore();
});

describe("DocsSearch", () => {
  const items = [
    { title: "Install", href: "/docs/install/", slug: "install", locale: "en", group: null },
    { title: "Theme", href: "/docs/theme/", slug: "theme", locale: "en", group: null },
  ];
  const input = () => find<HTMLInputElement>("[data-docs-search-input]");
  const options = () => [...document.querySelectorAll<HTMLElement>("[data-docs-search-list] [role='option']")];
  const urls = () => options().map((option) => option.getAttribute("href"));

  async function openSearch() {
    await mountPiece(renderer, "blocks/content/docs-search.astro", {
      items,
      locale: "en",
      indexUrl: "docs-search-index",
    });
    click(find("[data-docs-search-trigger]"));
    expect(options()).toHaveLength(2);
  }

  async function searchFor(query: string): Promise<Pending> {
    input().value = query;
    input().dispatchEvent(new Event("input", { bubbles: true }));
    await settle(200);
    const pending = searches.get(query);
    if (!pending) throw new Error(`no search ran for ${query}`);
    return pending;
  }

  it("ignores the Enter that ends an IME composition", async () => {
    await openSearch();
    expectImeSafe(input(), "/docs/install/");
  });

  it("leaves a click with a modifier key to the browser", async () => {
    await openSearch();
    const [, theme] = options();
    if (!theme) throw new Error("the second result is missing");
    expect(click(theme, { metaKey: true })).toBe(true);
    expect(click(theme, { ctrlKey: true })).toBe(true);
    expect(assign).not.toHaveBeenCalled();
    expect(click(theme)).toBe(false);
    expect(assign).toHaveBeenCalledWith("/docs/theme/");
  });

  it("keeps the newer results when an older search answers or fails last", async () => {
    await openSearch();
    const slow = await searchFor("ins");
    const broken = await searchFor("inst");
    const newer = await searchFor("theme");
    newer.resolve(["newer"]);
    await settle();
    expect(urls()).toEqual(["/docs/newer/"]);

    slow.resolve(["older"]);
    broken.reject(new Error("offline"));
    await settle();
    expect(urls()).toEqual(["/docs/newer/"]);
    expect(await searchFor("again")).toBeTruthy();
  });
});

describe("CommandPalette", () => {
  const groups = [
    {
      heading: "Pages",
      items: [
        { id: "docs", title: "Docs", href: "/docs/" },
        { id: "theme", title: "Toggle theme" },
      ],
    },
  ];
  const mountPalette = () => mountPiece(renderer, "components/command-palette.astro", { groups, modal: false });

  it("ignores the Enter that ends an IME composition", async () => {
    await mountPalette();
    expectImeSafe(find("[data-command-input]"), "/docs/");
  });

  it("leaves a link clicked with a modifier key to the browser and still runs other items", async () => {
    await mountPalette();
    const chosen: unknown[] = [];
    find("[data-command-palette]").addEventListener(BRAND_EVENTS.CommandPalette.event, (event) =>
      chosen.push((event as CustomEvent<{ id: string }>).detail.id),
    );
    click(find("[data-value='docs']"), { metaKey: true });
    click(find("[data-value='docs']"), { ctrlKey: true });
    expect(assign).not.toHaveBeenCalled();
    expect(chosen).toEqual([]);

    click(find("[data-value='theme']"), { metaKey: true });
    click(find("[data-value='docs']"));
    expect(chosen).toEqual(["theme", "docs"]);
    expect(assign).toHaveBeenCalledWith("/docs/");
  });
});

describe("SearchModal", () => {
  it("ignores the Enter that ends an IME composition", async () => {
    await mountPiece(renderer, "components/search-modal.astro", {
      results: [{ id: "install", title: "Install", href: "/docs/install/" }],
    });
    expectImeSafe(find("[data-search-input]"), "/docs/install/");
  });
});

describe("ConsentBanner", () => {
  it("moves focus to the first switch on Choose and back to Choose on Back", async () => {
    await mountPiece(renderer, "components/consent-banner.astro", {
      kinds: [
        { id: "analytics", label: "Analytics", body: "Counts visits." },
        { id: "marketing", label: "Marketing", body: "Shows offers." },
      ],
    });
    find("[data-consent='choose']").focus();
    click(find("[data-consent='choose']"));
    expect(document.activeElement).toBe(find("[data-consent-kind='analytics']"));
    click(find("[data-consent='back']"));
    expect(document.activeElement).toBe(find("[data-consent='choose']"));
  });
});

describe("Mark", () => {
  it("wears the 480px texture when small and the 960px one when large", async () => {
    const mark = (size: number) =>
      renderer.render("components/mark.astro", { props: { symbol: "Fx", material: "copper-sweep", size } });
    expect(await mark(24)).toContain("copper-sweep-480.webp");
    expect(await mark(24)).not.toContain("copper-sweep-960.webp");
    expect(await mark(120)).toContain("copper-sweep-960.webp");
  });
});

describe("NavBar", () => {
  const phone = () => find<HTMLDetailsElement>("[data-nav-bar-phone]");
  const mountOpen = async () => {
    await mountPiece(renderer, "components/nav-bar.astro", { links: [{ label: "Blog", href: "/blog/" }] });
    phone().open = true;
  };

  it("returns focus to the menu button when Escape closes the phone menu around it", async () => {
    await mountOpen();
    const link = find("[data-nav-bar-phone] a[href='/blog/']");
    link.focus();
    press(link, { key: "Escape" });
    expect(phone().open).toBe(false);
    expect(document.activeElement).toBe(find("[data-nav-bar-phone] > summary"));
  });

  it("leaves focus where it is when it was outside the phone menu", async () => {
    await mountOpen();
    const brand = find("[data-nav-aura='brand']");
    brand.focus();
    press(brand, { key: "Escape" });
    expect(phone().open).toBe(false);
    expect(document.activeElement).toBe(brand);
  });
});

describe("ReleaseTimelinePage", () => {
  const releases = [
    { v: "1.2.0", date: "2026-11-03", groups: [["Added", ["Cache for CI runs"]]] },
    { v: "1.1.0", date: "2026-10-03", groups: [["Fixed", ["Crash on start"]]] },
  ];
  const shownRows = () =>
    [...document.querySelectorAll<HTMLElement>("[data-slot='release-timeline'] > li")].map((row) => !row.hidden);
  const search = (query: string) => {
    const input = find<HTMLInputElement>("[data-release-search] input");
    input.value = query;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };

  it("hides the whole timeline row of a release that does not match, and brings it back", async () => {
    await mountPiece(renderer, "blocks/content/release-timeline-page.astro", { releases, filters: true });
    expect(shownRows()).toEqual([true, true]);
    search("crash");
    expect(shownRows()).toEqual([false, true]);
    search("nothing like this");
    expect(shownRows()).toEqual([false, false]);
    search("");
    expect(shownRows()).toEqual([true, true]);
  });
});

describe("DocsReference", () => {
  const page = (slug: string, headings: string[]) => ({
    slug,
    translationKey: slug,
    locale: "en",
    title: slug,
    groupPath: [],
    blocks: headings.map((text) => ({ kind: "h2", id: text.toLowerCase(), text })),
  });
  const slugs = ["welcome", "install", "license"];
  const site = {
    product: "Example",
    base: "https://example.com",
    github: "https://github.com/example/example",
    locale: "en",
    locales: ["en"],
    start: "welcome",
    order: slugs,
    menu: [{ group: null, pages: slugs.map((slug) => ({ title: slug, slug })) }],
    pages: {
      welcome: page("welcome", ["Overview"]),
      install: page("install", ["Steps", "Verify"]),
      license: page("license", []),
    },
  };
  const contents = (holder: string) =>
    [...document.querySelectorAll<HTMLElement>(`${holder} [data-rail-driver='scrollspy'] a`)]
      .filter((link) => !isHidden(link))
      .map((link) => link.textContent?.trim());

  it("lists the headings of the page that was opened, beside it and above it", async () => {
    await mountPiece(renderer, "blocks/content/docs-reference.astro", { site });
    expect(contents("[data-docs-page-rail='welcome']")).toEqual(["Overview"]);
    expect(contents("details")).toEqual(["Overview"]);

    click(find("[data-docs-key='install']"));
    await settle();
    expect(contents("[data-docs-page-rail='install']")).toEqual(["Steps", "Verify"]);
    expect(contents("details")).toEqual(["Steps", "Verify"]);

    click(find("[data-docs-key='license']"));
    await settle();
    expect(contents("details")).toEqual([]);
  });
});

describe("DocsLayout heading links", () => {
  const page = { slug: "guide", translationKey: "guide", locale: "en", title: "Guide", groupPath: [] };
  const site = {
    product: "Example",
    base: "https://example.com",
    github: "https://github.com/example/example",
    locale: "en",
    locales: ["en"],
    start: "guide",
    order: ["guide"],
    menu: [{ group: null, pages: [{ title: "Guide", slug: "guide" }] }],
    pages: { guide: page },
  };

  it("keeps the copy button out of the heading's name", async () => {
    const body =
      '<h2 id="install">Install <code>bun</code><a class="heading-anchor" href="#install" aria-label="Install"></a></h2>' +
      '<h3 id="named" aria-label="Kept">Named</h3>';
    await mountPiece(renderer, "blocks/content/docs-layout.astro", { site, page }, { default: body });
    const install = find("#install");
    expect(install.querySelector("[data-docs-heading-copy] [data-slot='copy-button']")).toBeTruthy();
    expect(install.getAttribute("aria-label")).toBe("Install bun");
    expect(find("#named").getAttribute("aria-label")).toBe("Kept");

    document.dispatchEvent(new Event("astro:before-swap"));
    expect(install.hasAttribute("aria-label")).toBe(false);
    expect(find("#named").getAttribute("aria-label")).toBe("Kept");
  });
});

describe("AskAiBar", () => {
  it("copies prompt before opening Gemini, surfaces visible status, and preserves modifier clicks", async () => {
    const steps: string[] = [];
    const writeText = mock((text: string) => {
      steps.push(`copy:${text}`);
      return Promise.resolve();
    });
    const open = spyOn(window, "open").mockImplementation((href) => {
      steps.push(`open:${String(href)}`);
      return null;
    });
    const previousClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const events: unknown[] = [];
    const onAsk = (event: Event) => events.push((event as CustomEvent).detail);
    document.addEventListener(BRAND_EVENTS.AskAiBar.event, onAsk);
    try {
      await mountPiece(renderer, "blocks/content/ask-ai-bar.astro", {
        url: "https://example.com/docs/intro/",
        title: "Intro",
        markdownUrl: "/docs/intro.md",
        providers: ["gemini"],
      });
      const gemini = find<HTMLAnchorElement>("a[data-ask-ai-provider='gemini']");
      const status = find<HTMLElement>("[data-ask-ai-status]");

      expect(click(gemini)).toBe(false);
      await settle();
      expect(steps[0]).toStartWith("copy:");
      expect(steps[1]).toBe("open:https://gemini.google.com/app");
      expect(status.textContent).toBe("Prompt copied. Paste it in Gemini.");
      expect(status.hasAttribute("data-visible")).toBe(true);
      expect(events).toEqual([{ provider: "gemini", action: "open", url: "https://example.com/docs/intro.md" }]);

      open.mockClear();
      expect(click(gemini, { metaKey: true })).toBe(true);
      await settle();
      expect(open).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener(BRAND_EVENTS.AskAiBar.event, onAsk);
      open.mockRestore();
      Object.defineProperty(navigator, "clipboard", { value: previousClipboard, configurable: true });
    }
  });

  it("emits resolved markdown URL on copy-md and coordinates live-region status across buttons", async () => {
    const writeText = mock(() => Promise.resolve());
    const previousClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(new Response("# Intro\n", { status: 200 }));
    const open = spyOn(window, "open").mockImplementation(() => null);
    const events: unknown[] = [];
    const onAsk = (event: Event) => events.push((event as CustomEvent).detail);
    document.addEventListener(BRAND_EVENTS.AskAiBar.event, onAsk);
    try {
      await mountPiece(renderer, "blocks/content/ask-ai-bar.astro", {
        url: "https://example.com/docs/intro/",
        title: "Intro",
        markdownUrl: "/docs/intro.md",
        providers: ["gemini"],
      });
      const promptBtn = find<HTMLButtonElement>("[data-ask-ai-copy-prompt]");
      const mdBtn = find<HTMLButtonElement>("[data-ask-ai-copy-md]");
      const status = find<HTMLElement>("[data-ask-ai-status]");

      click(mdBtn);
      await settle();
      expect(events).toEqual([{ provider: "markdown", action: "copy", url: "https://example.com/docs/intro.md" }]);
      expect(status.hasAttribute("data-visible")).toBe(false);

      click(promptBtn);
      await settle();
      click(find<HTMLAnchorElement>("a[data-ask-ai-provider='gemini']"));
      await settle();
      expect(status.textContent).toBe("Prompt copied. Paste it in Gemini.");
      expect(status.hasAttribute("data-visible")).toBe(true);
    } finally {
      document.removeEventListener(BRAND_EVENTS.AskAiBar.event, onAsk);
      fetchSpy.mockRestore();
      open.mockRestore();
      Object.defineProperty(navigator, "clipboard", { value: previousClipboard, configurable: true });
    }
  });

  it("rejects HTML soft-404 responses on copy-md and restores focus to the button", async () => {
    const writeText = mock(() => Promise.resolve());
    const previousClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("<!doctype html><html><body>Not found</body></html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
    const events: unknown[] = [];
    const onAsk = (event: Event) => events.push((event as CustomEvent).detail);
    document.addEventListener(BRAND_EVENTS.AskAiBar.event, onAsk);
    try {
      await mountPiece(renderer, "blocks/content/ask-ai-bar.astro", {
        url: "https://example.com/docs/missing/",
        title: "Missing",
        markdownUrl: "/docs/missing.md",
      });
      const mdBtn = find<HTMLButtonElement>("[data-ask-ai-copy-md]");
      mdBtn.focus();
      click(mdBtn);
      await settle();
      expect(writeText).not.toHaveBeenCalled();
      expect(events).toEqual([]);
      expect(mdBtn.textContent).toBe("Could not copy");
      expect(mdBtn.disabled).toBe(false);
      expect(document.activeElement).toBe(mdBtn);
    } finally {
      document.removeEventListener(BRAND_EVENTS.AskAiBar.event, onAsk);
      fetchSpy.mockRestore();
      Object.defineProperty(navigator, "clipboard", { value: previousClipboard, configurable: true });
    }
  });
});

describe("CopyButton", () => {
  const button = (selector: string) => find<HTMLButtonElement>(selector);
  const name = (selector: string) => button(selector).getAttribute("aria-label");

  it("keeps a name on Markdown code buttons and on buttons without copy labels", async () => {
    const write = spyOn(navigator.clipboard, "writeText").mockImplementation(() => Promise.resolve());
    await mountPiece(renderer, "components/copy-button.astro", { text: "bun add kit" });
    const processor = await createMarkdownProcessor({
      syntaxHighlight: false,
      rehypePlugins: corePlugins({ locales: ["en", "ar"], baseLocale: "en" }),
    });
    const fileURL = new URL("file:///site/src/content/docs/install.ar.md");
    const { code: html } = await processor.render("```ts\nconst a = 1;\n```", { fileURL });
    document.body.insertAdjacentHTML(
      "beforeend",
      `${html}<button data-slot="copy-button" data-copy-text="x" aria-label="Copy link">c</button>`,
    );
    const code = "[data-code-copy]";
    const bare = '[data-copy-text="x"]';

    click(button(code));
    click(button(bare));
    await settle();
    expect(write.mock.calls.map((call) => call[0])).toEqual(["const a = 1;", "x"]);
    expect(name(code)).toBe(arCommon.brandkit_common_copied);
    expect(name(bare)).toBe("Copy link");

    await settle(2100);
    expect(name(code)).toBe(kitWord("copyCode", "ar"));
    expect(name(bare)).toBe("Copy link");
    write.mockRestore();
  }, 10_000);
});
