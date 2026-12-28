import { describe, expect, it } from "bun:test";
import {
  DEFAULT_ASK_AI_INTENT,
  aiProviders,
  askAiHref,
  askAiLabel,
  askAiOrder,
  askAiPrompt,
  resolveAskAiUrl,
  type AskAiProvider,
} from "../src/ask-ai";

describe("resolveAskAiUrl", () => {
  it("prefers markdownUrl, then llmsUrl, then url, ignoring empty strings", () => {
    expect(
      resolveAskAiUrl({
        url: "https://example.com/page/",
        llmsUrl: "https://example.com/llms.txt",
        markdownUrl: "https://example.com/page.md",
      }),
    ).toBe("https://example.com/page.md");
    expect(
      resolveAskAiUrl({
        url: "https://example.com/page/",
        llmsUrl: "https://example.com/llms.txt",
        markdownUrl: "   ",
      }),
    ).toBe("https://example.com/llms.txt");
    expect(
      resolveAskAiUrl({
        url: "https://example.com/page/",
        llmsUrl: "",
      }),
    ).toBe("https://example.com/page/");
  });

  it("resolves relative markdownUrl and llmsUrl against absolute url and handles invalid base or blank url", () => {
    expect(
      resolveAskAiUrl({
        url: "https://example.com/docs/intro/",
        markdownUrl: "/docs/intro.md",
      }),
    ).toBe("https://example.com/docs/intro.md");
    expect(
      resolveAskAiUrl({
        url: "https://example.com/docs/intro/",
        llmsUrl: "../llms.txt",
      }),
    ).toBe("https://example.com/docs/llms.txt");
    expect(
      resolveAskAiUrl({
        url: "not a valid base url",
        markdownUrl: "/page.md",
      }),
    ).toBe("/page.md");
    expect(resolveAskAiUrl({ url: "   " })).toBe("");
  });
});

describe("askAiPrompt", () => {
  const base = { url: "https://example.com/post/", title: "Hello" };

  it("returns the custom prompt when non-empty and ignores whitespace-only prompts", () => {
    expect(askAiPrompt({ ...base, prompt: "Custom question" })).toBe("Custom question");
    expect(askAiPrompt({ ...base, prompt: "   " })).toBe(
      'Read "Hello" (https://example.com/post/) and summarize the key points clearly.',
    );
  });

  it("formats cleanly when url is empty or whitespace-only", () => {
    expect(askAiPrompt({ url: "   ", title: "Hello" })).toBe('Read "Hello" and summarize the key points clearly.');
    expect(askAiPrompt({ url: "" })).toBe("Read this page and summarize the key points clearly.");
  });

  it("builds distinct prompts for site, summarize, compare, and docs", () => {
    const prompts = {
      site: askAiPrompt({ ...base, intent: "site" }),
      summarize: askAiPrompt({ ...base, intent: "summarize" }),
      compare: askAiPrompt({ ...base, intent: "compare" }),
      docs: askAiPrompt({ ...base, intent: "docs" }),
    };
    expect(new Set(Object.values(prompts)).size).toBe(4);
    for (const prompt of Object.values(prompts)) {
      expect(prompt).toContain("https://example.com/post/");
      expect(prompt).toContain("Hello");
    }
    expect(askAiPrompt({ url: "https://example.com/post/" })).toBe(
      "Read https://example.com/post/ and summarize the key points clearly.",
    );
  });

  it("uses markdownUrl inside generated prompts when available", () => {
    const prompt = askAiPrompt({
      url: "https://example.com/post/",
      markdownUrl: "https://example.com/post.md",
    });
    expect(prompt).toContain("https://example.com/post.md");
    expect(prompt).not.toContain("https://example.com/post/");
  });
});

describe("aiProviders and askAiHref", () => {
  it("defaults askAiOrder to the quiet trio and DEFAULT_ASK_AI_INTENT to summarize", () => {
    expect(askAiOrder).toEqual(["chatgpt", "claude", "perplexity"]);
    expect(DEFAULT_ASK_AI_INTENT).toBe("summarize");
  });

  it("builds expected URLs for all 6 providers and marks only Gemini as non-prefilling", () => {
    const input = { url: "https://example.com/guide.md" };
    const encoded = encodeURIComponent(askAiPrompt(input));
    const expected: Record<AskAiProvider, string> = {
      chatgpt: `https://chatgpt.com/?q=${encoded}`,
      claude: `https://claude.ai/new?q=${encoded}`,
      perplexity: `https://www.perplexity.ai/search?q=${encoded}`,
      grok: `https://grok.com/?q=${encoded}`,
      "google-ai": `https://www.google.com/search?udm=50&q=${encoded}`,
      gemini: "https://gemini.google.com/app",
    };
    for (const [id, url] of Object.entries(expected) as [AskAiProvider, string][]) {
      expect(askAiHref(id, input)).toBe(url);
      expect(aiProviders[id].prefillsQuery).toBe(id !== "gemini");
      expect(askAiLabel(id)).toBe(aiProviders[id].label);
    }
    expect(askAiHref("gemini", input)).not.toContain("?q=");
    expect(askAiHref("gemini", input)).not.toContain("?prompt=");
  });
});
