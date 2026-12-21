import { describe, expect, it } from "bun:test";
import { tocFrom } from "../src/scroll-spy";
import { artFor, postArtKinds } from "../src/motion/line-art";
import { legalContents, legalIds, toLegalDocument, type LegalDoc } from "../src/legal-page";
import { KIND_ORDER, KIND_TONE, kindsOf } from "../src/changelog";
import { type, rail, measure } from "../src/recipes";

describe("tocFrom", () => {
  const headings = [
    { depth: 1, slug: "title", text: "Title" },
    { depth: 2, slug: "setup", text: "Setup" },
    { depth: 3, slug: "install", text: "Install" },
    { depth: 4, slug: "deep", text: "Deep" },
    { depth: 2, slug: "", text: "No id" },
  ];

  it("keeps h2 and h3 by default", () => {
    expect(tocFrom(headings)).toEqual([
      { id: "setup", label: "Setup", depth: 2 },
      { id: "install", label: "Install", depth: 3 },
    ]);
  });

  it("takes other depths, the shallowest at depth 2", () => {
    expect(tocFrom(headings, [3, 4]).map((h) => h.depth)).toEqual([2, 3]);
    expect(tocFrom(headings, [])).toEqual([]);
  });
});

describe("artFor", () => {
  it("steps through the kinds by number and hashes strings stably", () => {
    expect<string>(artFor(0)).toBe(postArtKinds[0] ?? "");
    expect<string>(artFor(postArtKinds.length + 1)).toBe(postArtKinds[1] ?? "");
    expect<string>(artFor(-1)).toBe(postArtKinds[postArtKinds.length - 1] ?? "");
    expect(artFor("my-post")).toBe(artFor("My-Post"));
    expect<readonly string[]>(postArtKinds).toContain(artFor("anything at all"));
    expect(artFor("x", ["rings"])).toBe("rings");
  });
});

describe("toLegalDocument", () => {
  const doc: LegalDoc = {
    id: "privacy",
    tab: "Privacy policy",
    title: ["Privacy ", "Policy."],
    updated: "2026-05-20",
    short: "What we collect.",
    sections: [
      { id: "0", title: "Scope", blocks: [["p", "Hi."]] },
      { id: "1", title: "What we collect", blocks: [] },
    ],
    other: "Read the terms",
    history: "https://example.com/commits",
    close: { label: "Open an issue", href: "https://example.com/issues" },
    ask: "Questions?",
  };

  it("keeps the title, lede, closing lines and section ids", () => {
    const page = toLegalDocument(doc);
    expect(page).toMatchObject({
      id: "privacy",
      title: "Privacy Policy.",
      accent: "Policy.",
      updated: "2026-05-20",
      lede: "What we collect.",
      ask: "Questions?",
      history: "https://example.com/commits",
    });
    expect(page.close).toEqual({ label: "Open an issue", href: "https://example.com/issues" });
    expect(legalContents(page)).toEqual(legalIds(doc));
  });

  it("leaves ids bare with an empty prefix", () => {
    expect(legalContents({ ...toLegalDocument(doc), id: "" }).map((s) => s.id)).toEqual(["scope", "what-we-collect"]);
  });
});

describe("changelog kinds", () => {
  it("orders Keep a Changelog's kinds first and colors every one", () => {
    expect(KIND_ORDER.slice(0, 6)).toEqual(["Added", "Changed", "Deprecated", "Removed", "Fixed", "Security"]);
    for (const kind of KIND_ORDER) expect(KIND_TONE[kind]).toBeTruthy();
    expect(KIND_TONE.Deprecated).toBe("warning");
    expect(KIND_TONE.Security).toBe("info");
    expect(
      kindsOf([
        {
          v: "1",
          date: "2026-01-01",
          groups: [
            ["Security", ["a"]],
            ["Deprecated", ["b"]],
            ["Added", ["c"]],
          ],
        },
      ]),
    ).toEqual(["Added", "Deprecated", "Security"]);
  });
});

describe("recipes", () => {
  it("keeps labels sentence case: no mono, uppercase or tracking", () => {
    for (const value of Object.values(type)) expect(value).not.toMatch(/font-mono|uppercase|tracking-\[0\.1/);
    expect(rail).toContain("12rem_minmax(0,46rem)");
    expect(measure).toBe("max-w-[46rem]");
  });
});
