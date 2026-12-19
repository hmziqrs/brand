import { describe, expect, it } from "bun:test";
import {
  canShare,
  platformOf,
  shareHref,
  shareOrder,
  socialIcon,
  socialLabel,
  socialPlatforms,
  type SocialPlatform,
} from "../src/social";

describe("platformOf", () => {
  it("knows names and aliases, any case or spacing", () => {
    const cases: [string, SocialPlatform][] = [
      ["X", "x"],
      ["twitter", "x"],
      ["Twitter", "x"],
      ["GitHub", "github"],
      ["mail", "mail"],
      ["Email", "mail"],
      ["e-mail", "mail"],
      ["Hacker News", "hackernews"],
      ["hacker news", "hackernews"],
      ["HN", "hackernews"],
      ["LinkedIn", "linkedin"],
      ["bsky", "bluesky"],
      ["feed", "rss"],
      ["Website", "link"],
    ];
    for (const [input, platform] of cases) expect(platformOf(input), input).toBe(platform);
  });

  it("knows URLs by host", () => {
    const cases: [string, SocialPlatform][] = [
      ["https://x.com/hmziqrs", "x"],
      ["https://twitter.com/hmziqrs", "x"],
      ["https://mobile.twitter.com/hmziqrs", "x"],
      ["https://www.github.com/hmziqrs", "github"],
      ["https://www.linkedin.com/in/hmziq", "linkedin"],
      ["https://bsky.app/profile/hmziq.rs", "bluesky"],
      ["https://news.ycombinator.com/user?id=hmziq", "hackernews"],
      ["https://youtu.be/abc", "youtube"],
      ["https://t.me/hmziq", "telegram"],
      ["https://hmziq.substack.com", "substack"],
      ["https://mastodon.social/@hmziq", "mastodon"],
      ["mailto:hi@hmziq.rs", "mail"],
      ["MAILTO:hi@hmziq.rs", "mail"],
      ["github.com/hmziqrs", "github"],
      ["//x.com/hmziqrs", "x"],
      ["https://blog.hmziq.rs/rss.xml", "rss"],
    ];
    for (const [input, platform] of cases) expect(platformOf(input), input).toBe(platform);
  });

  it("names nothing for unknown names and hosts", () => {
    expect(platformOf("")).toBeUndefined();
    expect(platformOf("my blog")).toBeUndefined();
    expect(platformOf("https://example.com")).toBeUndefined();
    expect(platformOf("https://notx.com/a")).toBeUndefined();
    expect(platformOf("ftp://x.com/a")).toBeUndefined();
  });
});

describe("glyphs and labels", () => {
  it("draws logos and line icons", () => {
    const x = socialIcon("x");
    expect(x.kind).toBe("logo");
    if (x.kind === "logo") {
      expect(x.path.length).toBeGreaterThan(20);
      expect(x.size).toBe("size-glyph");
    }
    expect(socialIcon("mail")).toEqual({ kind: "line", icon: "mail", size: "size-4" });
    expect(socialIcon("rss")).toEqual({ kind: "line", icon: "rss", size: "size-4" });
    expect(socialIcon("link")).toEqual({ kind: "line", icon: "link", size: "size-4" });
    expect(socialIcon("linkedin")).toMatchObject({ kind: "logo", size: "size-glyph" });
  });

  it("labels every platform", () => {
    expect(socialLabel("hackernews")).toBe("Hacker News");
    expect(socialLabel("github")).toBe("GitHub");
    for (const id of Object.keys(socialPlatforms) as SocialPlatform[]) expect(socialLabel(id)).toBeTruthy();
  });
});

describe("shareHref", () => {
  const page = { url: "https://blog.hmziq.rs/posts/a b?x=1&y=2", title: "Rust & the web: #1" };
  const u = encodeURIComponent(page.url);
  const t = encodeURIComponent(page.title);

  it("encodes every part", () => {
    expect(shareHref("x", page)).toBe(`https://x.com/intent/tweet?text=${t}&url=${u}`);
    expect(shareHref("linkedin", page)).toBe(`https://www.linkedin.com/sharing/share-offsite/?url=${u}`);
    expect(shareHref("hackernews", page)).toBe(`https://news.ycombinator.com/submitlink?u=${u}&t=${t}`);
    expect(shareHref("reddit", page)).toBe(`https://www.reddit.com/submit?url=${u}&title=${t}`);
    expect(shareHref("facebook", page)).toBe(`https://www.facebook.com/sharer/sharer.php?u=${u}`);
    expect(shareHref("telegram", page)).toBe(`https://t.me/share/url?url=${u}&text=${t}`);
    expect(shareHref("mail", page)).toBe(`mailto:?subject=${t}&body=${u}`);
    expect(shareHref("x", page)).not.toContain(" ");
  });

  it("credits an X handle only when given, without the @", () => {
    expect(shareHref("x", { ...page, via: "@hmziqrs" })).toBe(
      `https://x.com/intent/tweet?text=${t}&url=${u}&via=hmziqrs`,
    );
    expect(shareHref("x", { ...page, via: "" })).not.toContain("via=");
  });

  it("has no share link for profile-only platforms", () => {
    expect(shareHref("github", page)).toBeUndefined();
    expect(canShare("github")).toBe(false);
    expect(shareOrder.every(canShare)).toBe(true);
    expect(shareOrder).toEqual(["x", "linkedin", "hackernews", "reddit", "facebook", "telegram"]);
  });
});
