import { describe, expect, it } from "bun:test";
import { absoluteUrl, applyTrailingSlash, isExternalPath, joinBase, stripBase } from "../src/paths";

describe("joinBase", () => {
  it("prefixes root-relative paths", () => {
    expect(joinBase("/blog", "/a")).toBe("/blog/a");
    expect(joinBase("/blog/", "/a")).toBe("/blog/a");
    expect(joinBase("blog", "/a/b/")).toBe("/blog/a/b/");
    expect(joinBase("/", "/a")).toBe("/a");
    expect(joinBase("", "/a")).toBe("/a");
  });
  it("returns the base for / keeping its trailing slash as given", () => {
    expect(joinBase("/blog", "/")).toBe("/blog");
    expect(joinBase("/blog/", "/")).toBe("/blog/");
    expect(joinBase("/", "/")).toBe("/");
  });
  it("passes external and relative URLs through", () => {
    for (const url of [
      "https://x.com/a",
      "mailto:a@b.c",
      "tel:+1",
      "//cdn.test/a.png",
      "#top",
      "?q=1",
      "a/b",
      "./a",
      "../a",
    ]) {
      expect(joinBase("/blog", url)).toBe(url);
    }
    expect(isExternalPath("data:image/png;base64,AA")).toBe(true);
    expect(isExternalPath("/a")).toBe(false);
  });
});

describe("stripBase", () => {
  it("removes the base segment-aware", () => {
    expect(stripBase("/blog", "/blog/a")).toBe("/a");
    expect(stripBase("/blog/", "/blog/a/")).toBe("/a/");
    expect(stripBase("/blog", "/blog")).toBe("/");
    expect(stripBase("/blog", "/blog/")).toBe("/");
    expect(stripBase("/blog", "/blogger")).toBe("/blogger");
    expect(stripBase("/", "/a")).toBe("/a");
  });
});

describe("absoluteUrl", () => {
  it("resolves paths on the origin root", () => {
    expect(absoluteUrl("https://blog.hmziq.rs", "/og.png")).toBe("https://blog.hmziq.rs/og.png");
    expect(absoluteUrl("https://blog.hmziq.rs/", "og.png")).toBe("https://blog.hmziq.rs/og.png");
    expect(absoluteUrl("https://example.com/docs/", "/a")).toBe("https://example.com/a");
  });
  it("leaves absolute URLs alone and completes protocol-relative ones", () => {
    expect(absoluteUrl("https://a.test", "https://b.test/x?y=1")).toBe("https://b.test/x?y=1");
    expect(absoluteUrl("https://a.test", "//cdn.test/x.png")).toBe("https://cdn.test/x.png");
  });
});

describe("applyTrailingSlash", () => {
  it("leaves paths unchanged when ignore", () => {
    expect(applyTrailingSlash("/posts", "ignore")).toBe("/posts");
    expect(applyTrailingSlash("/posts/", "ignore")).toBe("/posts/");
  });
  it("adds trailing slashes to routes and preserves file extensions, queries and hashes when always", () => {
    expect(applyTrailingSlash("/", "always")).toBe("/");
    expect(applyTrailingSlash("/posts", "always")).toBe("/posts/");
    expect(applyTrailingSlash("/posts/", "always")).toBe("/posts/");
    expect(applyTrailingSlash("/posts?page=2#top", "always")).toBe("/posts/?page=2#top");
    expect(applyTrailingSlash("/rss.xml", "always")).toBe("/rss.xml");
    expect(applyTrailingSlash("/llms.txt", "always")).toBe("/llms.txt");
    expect(applyTrailingSlash("https://x.com/a", "always")).toBe("https://x.com/a");
  });
  it("strips trailing slashes except root when never", () => {
    expect(applyTrailingSlash("/", "never")).toBe("/");
    expect(applyTrailingSlash("/posts/", "never")).toBe("/posts");
    expect(applyTrailingSlash("/posts/?page=2#top", "never")).toBe("/posts?page=2#top");
    expect(applyTrailingSlash("/posts", "never")).toBe("/posts");
  });
});
