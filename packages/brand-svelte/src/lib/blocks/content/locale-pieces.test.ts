import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { cleanup, render } from "@testing-library/svelte";
import { baseLocale, overwriteGetLocale, type locales } from "$paraglide/runtime.js";
import { kitWord } from "@hmziqrs/brand-core/i18n/words";
import arCommon from "../../../../../brand-core/messages/common/ar.json";
import FooterBottom from "$brand/components/footer-bottom.svelte";
import LocalizedHead from "$brand/components/localized-head.svelte";
import Prose from "../site/prose.svelte";
import NotFoundPage from "./not-found-page.svelte";
import ReleaseFilters from "./release-filters.svelte";
import ReleaseHead from "./release-head.svelte";
import ReleaseNotes from "./release-notes.svelte";
import RichText from "./rich-text.svelte";

const speak = (locale: (typeof locales)[number]) => overwriteGetLocale(() => locale);
const release = { v: "1.0.0", date: "2026-01-02", groups: [["Added", ["Run `bun add`"]]] as [string, string[]][] };

afterEach(() => {
  cleanup();
  speak(baseLocale);
  document.head.innerHTML = "";
});

describe("pieces in another locale", () => {
  test("translates the footer credit and keeps the kit's name in it", () => {
    speak("ar");
    const link = render(FooterBottom).container.querySelector("[data-slot='site-credit']");
    expect(link?.textContent).toBe("مبني باستخدام hmziq brand kit");
    expect(link?.getAttribute("dir")).toBe("auto");
  });

  test("translates the change kinds wherever a release names them", () => {
    speak("ar");
    const filters = render(ReleaseFilters, { releases: [release] }).container;
    expect(filters.textContent).toContain("إضافات");
    const head = render(ReleaseHead, { release }).container;
    expect(head.querySelector("[data-kind='Added']")?.textContent?.trim()).toBe("إضافات 1");
    const notes = render(ReleaseNotes, { release }).container;
    expect(notes.querySelector("[data-group='Added'] [data-group-toggle]")?.textContent).toContain("إضافات");
  });

  test("points the 404 links at the active locale once", () => {
    speak("ar");
    const data = {
      status: "404",
      host: "example.com",
      title: "Gone",
      home: { label: "Home", href: "/" },
      docs: { label: "Docs", href: "/ar/docs/" },
      hint: "",
      next: {
        title: "Next",
        command: "",
        line: "",
        pages: [
          { title: "Rules", dek: "", meta: "", href: "/rules/" },
          { title: "Away", dek: "", meta: "", href: "https://other.test/page" },
        ],
      },
    };
    const page = render(NotFoundPage, { data, art: false }).container;
    const hrefs = [...page.querySelectorAll("a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/ar");
    expect(hrefs).toContain("/ar/docs/");
    expect(hrefs).toContain("/ar/rules/");
    expect(hrefs).toContain("https://other.test/page");
    expect(hrefs.filter((href) => href === "/" || href?.startsWith("/ar/ar"))).toEqual([]);
  });
});

describe("head and inline code", () => {
  const hreflangs = (languages: string[]) => {
    render(LocalizedHead, { path: "/about/", locales: languages });
    const found = {
      alternates: document.head.querySelectorAll("link[hreflang]").length,
      canonical: document.head.querySelector("link[rel='canonical']") !== null,
    };
    cleanup();
    return found;
  };

  test("emits hreflang only when there are two locales or more", () => {
    expect(hreflangs(["en"])).toEqual({ alternates: 0, canonical: true });
    expect(hreflangs(["en", "ar"])).toEqual({ alternates: 3, canonical: true });
  });

  test("gives inline code dir=ltr", () => {
    const page = render(RichText, { text: "Run `bun add`" }).container;
    expect(page.querySelector("code")?.getAttribute("dir")).toBe("ltr");
  });
});

describe("Prose Markdown copy buttons", () => {
  const settle = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
  const button =
    `<button type="button" data-slot="copy-button" data-code-copy="" data-copy-text="bun i" ` +
    `aria-label="${kitWord("copyCode", "ar")}" data-copy-label="${kitWord("copyCode", "ar")}" ` +
    `data-copied-label="${arCommon.brandkit_common_copied}">c</button>`;

  test("copies the fence, says so and takes its name back", async () => {
    const write = spyOn(navigator.clipboard, "writeText").mockImplementation(() => Promise.resolve());
    const host = render(Prose).container.querySelector<HTMLElement>("[data-slot='prose']");
    host?.insertAdjacentHTML("beforeend", button);
    const copy = host?.querySelector<HTMLButtonElement>("[data-code-copy]");

    copy?.click();
    await settle();
    expect(write.mock.calls).toEqual([["bun i"]]);
    expect(copy?.getAttribute("aria-label")).toBe(arCommon.brandkit_common_copied);

    await settle(2100);
    expect(copy?.getAttribute("aria-label")).toBe(kitWord("copyCode", "ar"));
    write.mockRestore();
  }, 10_000);
});
