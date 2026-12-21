import { describe, expect, it } from "bun:test";
import { loadCodeLanguage as loadServerLanguage, tokenize as tokenizeServer } from "../src/code-tokenize.ts";
import { loadCodeLanguage as loadBrowserLanguage, tokenize as tokenizeBrowser } from "../src/code-tokenize-browser.ts";

const sample = "const answer: number = 42;";

describe("code-tokenize", () => {
  it("highlights typescript synchronously", () => {
    const lines = tokenizeServer(sample, "typescript");
    expect(lines.length).toBe(1);
    expect(lines[0]?.some((token) => Boolean(token.color))).toBe(true);
  });

  it("colors yaml keys and strings differently", () => {
    const [line = []] = tokenizeServer('title: "Home"', "yaml");
    const colorOf = (part: string) => line.find((token) => token.content.includes(part))?.color;
    expect(colorOf("title")).toBeDefined();
    expect(colorOf("Home")).toBeDefined();
    expect(colorOf("title")).not.toBe(colorOf("Home"));
  });

  it("returns plain text for text language", () => {
    const lines = tokenizeServer("first\nsecond", "text");
    expect(lines).toEqual([[{ content: "first" }], [{ content: "second" }]]);
  });

  it("resolves loadCodeLanguage to false", async () => {
    expect(await loadServerLanguage("typescript")).toBe(false);
  });
});

describe("code-tokenize-browser", () => {
  it("returns plain tokens before load and highlights after loading the grammar", async () => {
    const before = tokenizeBrowser(sample, "typescript");
    expect(before).toEqual([[{ content: sample }]]);

    expect(await loadBrowserLanguage("typescript")).toBe(true);

    const after = tokenizeBrowser(sample, "typescript");
    expect(after.length).toBe(1);
    expect(after[0]?.some((token) => Boolean(token.color))).toBe(true);

    expect(await loadBrowserLanguage("typescript")).toBe(false);
    expect(await loadBrowserLanguage("text")).toBe(false);
  });

  it("highlights yaml once its grammar loads", async () => {
    expect(await loadBrowserLanguage("yaml")).toBe(true);
    const [line = []] = tokenizeBrowser('title: "Home"', "yaml");
    expect(line.some((token) => Boolean(token.color))).toBe(true);
  });
});
