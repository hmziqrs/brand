import { describe, expect, it } from "bun:test";
import {
  AI_SEARCH_BOTS,
  AI_TRAINING_BOTS,
  localeFromPath,
  localizedAlternates,
  localizedChrome,
  localizedHrefFor,
  localizedLinkHref,
  localizedPath,
  localizeMarkdownLinks,
  localizedSitemap,
  localizedUrl,
  robotsText,
  sitemapIndex,
  stripLocale,
  suggestLocale,
} from "../src/i18n/routing";

const locales = ["en", "ar"];
const site = { url: "https://brand.example/", baseLocale: "en" };

describe("locale prefixes", () => {
  it("reads the locale from the first segment and falls back to the base", () => {
    expect(localeFromPath("/ar/docs", locales)).toBe("ar");
    expect(localeFromPath("/AR", locales)).toBe("ar");
    expect(localeFromPath("/docs/ar", locales)).toBe("en");
    expect(localeFromPath("/en/docs", locales)).toBe("en");
    expect(localeFromPath("/", locales)).toBe("en");
  });

  it("strips only a non-base locale prefix", () => {
    expect(stripLocale("/ar/docs/intro?x=1#top", locales)).toBe("/docs/intro?x=1#top");
    expect(stripLocale("/ar", locales)).toBe("/");
    expect(stripLocale("/ar/", locales)).toBe("/");
    expect(stripLocale("/en/docs", locales)).toBe("/en/docs");
    expect(stripLocale("/arabic", locales)).toBe("/arabic");
  });
});

describe("localizedPath", () => {
  it("leaves the base locale unprefixed and prefixes the others", () => {
    expect(localizedPath("/docs", "en", { locales })).toBe("/docs");
    expect(localizedPath("/docs", "ar", { locales })).toBe("/ar/docs");
    expect(localizedPath("/", "en", { locales })).toBe("/");
    expect(localizedPath("/", "ar", { locales })).toBe("/ar");
  });

  it("switches an existing prefix and keeps the query and fragment", () => {
    expect(localizedPath("/ar/docs?q=1#a", "en", { locales })).toBe("/docs?q=1#a");
    expect(localizedPath("/docs/?q=1", "ar", { locales })).toBe("/ar/docs/?q=1");
  });

  it("honours the base path", () => {
    expect(localizedPath("/docs", "en", { locales, basePath: "/site/" })).toBe("/site/docs");
    expect(localizedPath("/", "en", { locales, basePath: "/site" })).toBe("/site/");
    expect(localizedPath("/", "ar", { locales, basePath: "/site" })).toBe("/site/ar");
    expect(localizedPath("/", "en", { locales, basePath: "/" })).toBe("/");
  });
});

describe("localizedPath and the trailing slash of the site", () => {
  it("follows the setting and leaves files alone", () => {
    const always = { locales, trailingSlash: "always" } as const;
    expect(localizedPath("/docs/submit?x=1#y", "en", always)).toBe("/docs/submit/?x=1#y");
    expect(localizedPath("/", "ar", always)).toBe("/ar/");
    expect(localizedPath("/rss.xml", "ar", always)).toBe("/ar/rss.xml");
    expect(localizedPath("/docs/", "en", { locales, trailingSlash: "never" })).toBe("/docs");
    expect(localizedPath("/docs", "en", { locales })).toBe("/docs");
  });
});

describe("alternates and sitemap with a trailing slash setting", () => {
  it("follows the setting, and changes nothing without one", () => {
    const slashed = localizedAlternates("/docs", locales, { ...site, trailingSlash: "always" });
    expect(slashed.canonical).toBe("https://brand.example/docs/");
    expect(slashed.alternates.map((entry) => entry.href)).toContain("https://brand.example/ar/docs/");
    expect(localizedAlternates("/docs", locales, site).canonical).toBe("https://brand.example/docs");
    const xml = localizedSitemap([{ path: "/docs", mdTwin: true }], locales, { ...site, trailingSlash: "always" });
    expect(xml).toContain("<loc>https://brand.example/ar/docs/</loc>");
    expect(xml).toContain("https://brand.example/docs.md");
    expect(localizedSitemap([{ path: "/docs" }], locales, site)).toContain("<loc>https://brand.example/docs</loc>");
  });
});

describe("localizedHrefFor", () => {
  const docPages = { intro: {}, install: {} };
  it("localizes every link to the locale and falls back to the base locale for a docs page the locale lacks", () => {
    const go = localizedHrefFor("ar", { locales, baseLocale: "en", basePath: "/kit" }, docPages);
    expect(go("/docs/intro")).toBe("/kit/ar/docs/intro");
    expect(go("/docs/quick-start?x=1")).toBe("/kit/docs/quick-start?x=1");
    expect(go("/docs")).toBe("/kit/ar/docs");
    expect(go("/docs/intro?x=1")).toBe("/kit/ar/docs/intro?x=1");
    expect(go("/docs/intro#top")).toBe("/kit/ar/docs/intro#top");
    expect(go("/docs/quick-start#top")).toBe("/kit/docs/quick-start#top");
    expect(go("/docs?x=1")).toBe("/kit/ar/docs?x=1");
    expect(go("/contact/")).toBe("/kit/ar/contact/");
    expect(go("/")).toBe("/kit/ar");
  });
});

describe("localizedChrome", () => {
  it("sends nav, call to action and footer links through the localizer", () => {
    const chrome = localizedChrome(
      {
        nav: [
          { label: "Docs", href: "/docs" },
          { label: "More", children: [{ label: "About", href: "/about" }] },
        ],
        cta: { label: "Start", href: "/start" },
        footer: { columns: [{ title: "Site", links: [{ label: "Blog", href: "/blog" }] }] },
      },
      (href) => `/ar${href}`,
    );
    expect(chrome.nav.href).toBe("/ar/");
    expect(chrome.nav.links.map((link) => link.href ?? link.children?.[0]?.href)).toEqual(["/ar/docs", "/ar/about"]);
    expect(chrome.nav.cta?.href).toBe("/ar/start");
    expect(chrome.footer.columns[0]?.links[0]?.href).toBe("/ar/blog");
  });
});

describe("localizeMarkdownLinks", () => {
  it("localizes root-relative links inside markdown text, nested in arrays and objects", () => {
    const go = (href: string) => `/ar${href}`;
    expect(
      localizeMarkdownLinks([["p", "See the [docs](/docs) and [pricing](/pricing/)."], { href: "/contact" }], go),
    ).toEqual([["p", "See the [docs](/ar/docs) and [pricing](/ar/pricing/)."], { href: "/contact" }]);
    expect(localizeMarkdownLinks("plain text", go)).toBe("plain text");
  });
});

describe("alternates", () => {
  it("lists every locale with x-default on the base and a self canonical", () => {
    const alternates = localizedAlternates("/pricing", locales, { ...site, locale: "ar" });
    expect(alternates).toEqual({
      canonical: "https://brand.example/ar/pricing",
      xDefault: "https://brand.example/pricing",
      alternates: [
        { locale: "en", hreflang: "en", href: "https://brand.example/pricing" },
        { locale: "ar", hreflang: "ar", href: "https://brand.example/ar/pricing" },
      ],
    });
  });

  it("defaults the canonical to the base locale", () => {
    expect(localizedAlternates("/", locales, site).canonical).toBe("https://brand.example/");
  });

  it("points x-default and the canonical at the first locale that has the page when the base does not", () => {
    const alternates = localizedAlternates("/tags/only", ["ar"], { ...site, baseLocale: "en" });
    expect(alternates.xDefault).toBe("https://brand.example/ar/tags/only");
    expect(alternates.canonical).toBe("https://brand.example/ar/tags/only");
    expect(alternates.alternates).toEqual([
      { locale: "ar", hreflang: "ar", href: "https://brand.example/ar/tags/only" },
    ]);
  });

  it("keeps the base locale as x-default when the page has it, whatever the order of the list", () => {
    const alternates = localizedAlternates("/docs/intro", ["de", "en"], { ...site, baseLocale: "en" });
    expect(alternates.xDefault).toBe("https://brand.example/docs/intro");
    expect(alternates.canonical).toBe("https://brand.example/docs/intro");
  });

  it("points the canonical at the fallback when the page has no copy in the current locale", () => {
    const alternates = localizedAlternates("/pricing", locales, { ...site, locale: "ur" });
    expect(alternates.canonical).toBe("https://brand.example/pricing");
    expect(alternates.alternates.map((alternate) => alternate.href)).toContain(alternates.canonical);
    const only = localizedAlternates("/tags/only", ["ar"], { ...site, locale: "en" });
    expect(only.canonical).toBe("https://brand.example/ar/tags/only");
  });

  it("builds absolute urls without a double slash", () => {
    expect(localizedUrl("/a", "ar", site.url, { locales, basePath: "/x" })).toBe("https://brand.example/x/ar/a");
  });
});

describe("suggestLocale", () => {
  it("suggests the best supported language that differs from the current one", () => {
    expect(suggestLocale(["ar-SA", "en-GB"], "en", locales)).toBe("ar");
    expect(suggestLocale(["en-GB", "ar"], "en", locales)).toBeUndefined();
    expect(suggestLocale(["fr"], "en", locales)).toBeUndefined();
    expect(suggestLocale([], "en", locales)).toBeUndefined();
  });
});

describe("localizedSitemap", () => {
  it("emits one url per locale with alternates and escapes the xml", () => {
    const xml = localizedSitemap(
      [
        { path: "/faq?a=1&b=2", lastmod: "2026-01-02" },
        { path: "/ar-only", locales: ["ar"] },
      ],
      locales,
      site,
    );
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml.match(/<loc>/g)).toHaveLength(3);
    expect(xml).toContain("<loc>https://brand.example/faq?a=1&amp;b=2</loc>");
    expect(xml).toContain("<loc>https://brand.example/ar/faq?a=1&amp;b=2</loc>");
    expect(xml).toContain("<lastmod>2026-01-02</lastmod>");
    expect(xml).toContain('hreflang="x-default" href="https://brand.example/faq?a=1&amp;b=2"');
    expect(xml).toContain("<loc>https://brand.example/ar/ar-only</loc>");
    expect(xml).not.toContain("<loc>https://brand.example/ar-only</loc>");
    expect(xml).toContain('hreflang="x-default" href="https://brand.example/ar/ar-only"');
  });
});
describe("sitemap twins, priority, and robots", () => {
  it("emits a markdown twin alternate per locale only when asked", () => {
    const withTwin = localizedSitemap([{ path: "/guide/", mdTwin: true }], locales, site);
    expect(withTwin).toContain(
      '<xhtml:link rel="alternate" type="text/markdown" hreflang="en" href="https://brand.example/guide.md" />',
    );
    expect(withTwin).toContain(
      '<xhtml:link rel="alternate" type="text/markdown" hreflang="ar" href="https://brand.example/ar/guide.md" />',
    );
    const home = localizedSitemap([{ path: "/", mdTwin: true }], ["en"], site);
    expect(home).toContain('href="https://brand.example/index.md"');

    const without = localizedSitemap([{ path: "/guide/" }], locales, site);
    expect(without).not.toContain("text/markdown");

    const subset = localizedSitemap([{ path: "/guide/", mdTwin: ["en"] }], locales, site);
    expect(subset).toContain(
      '<xhtml:link rel="alternate" type="text/markdown" hreflang="en" href="https://brand.example/guide.md" />',
    );
    expect(subset).not.toContain('type="text/markdown" hreflang="ar"');
  });

  it("emits priority and changefreq only when supplied and never invents lastmod", () => {
    const bare = localizedSitemap([{ path: "/bare" }], ["en"], site);
    expect(bare).not.toContain("<lastmod>");
    expect(bare).not.toContain("<priority>");
    expect(bare).not.toContain("<changefreq>");

    const rich = localizedSitemap([{ path: "/rich", priority: 0.8, changefreq: "weekly" }], ["en"], site);
    expect(rich).toContain("<priority>0.8</priority>");
    expect(rich).toContain("<changefreq>weekly</changefreq>");
    expect(rich).not.toContain("<lastmod>");
  });

  it("points the sitemap index at the split sitemap", () => {
    expect(sitemapIndex({ url: "https://brand.example/", basePath: "/kit" })).toContain(
      "<sitemap><loc>https://brand.example/kit/sitemap-0.xml</loc></sitemap>",
    );
  });

  it("limits sitemap urls to the declared locale subset", () => {
    const xml = localizedSitemap([{ path: "/only-ar", locales: ["ar"] }], locales, site);
    expect(xml.match(/<loc>/g)).toHaveLength(1);
    expect(xml).toContain("<loc>https://brand.example/ar/only-ar</loc>");
    expect(xml).not.toContain('only-ar</loc>\n    <xhtml:link rel="alternate" hreflang="en"');
  });

  it("builds robots text with allow, disallow, extra lines, and the sitemap", () => {
    expect(robotsText({ sitemapUrl: "https://brand.example/sitemap-index.xml" })).toBe(
      "User-agent: *\nAllow: /\nSitemap: https://brand.example/sitemap-index.xml\n",
    );
    expect(
      robotsText({
        sitemapUrl: "https://brand.example/sitemap-index.xml",
        allow: ["/docs/"],
        disallow: ["/admin/", "/drafts/"],
        extra: "Host: brand.example",
      }),
    ).toBe(
      "User-agent: *\nAllow: /docs/\nDisallow: /admin/\nDisallow: /drafts/\nHost: brand.example\nSitemap: https://brand.example/sitemap-index.xml\n",
    );
  });

  it("emits AI crawler policy groups and custom groups only when requested", () => {
    const searchOnly = robotsText({ ai: "search-only", sitemapUrl: "https://brand.example/sitemap.xml" });
    for (const bot of AI_SEARCH_BOTS) expect(searchOnly).toContain(`User-agent: ${bot}`);
    for (const bot of AI_TRAINING_BOTS) expect(searchOnly).toContain(`User-agent: ${bot}`);
    expect(AI_TRAINING_BOTS).toContain("Google-Extended");
    expect(AI_TRAINING_BOTS).toContain("Applebot-Extended");
    expect(AI_TRAINING_BOTS).toContain("CCBot");
    expect(AI_TRAINING_BOTS).toContain("Meta-ExternalAgent");
    expect(searchOnly).toBe(
      [
        "User-agent: *",
        "Allow: /",
        "",
        "User-agent: OAI-SearchBot",
        "User-agent: Claude-SearchBot",
        "User-agent: PerplexityBot",
        "Allow: /",
        "",
        "User-agent: GPTBot",
        "User-agent: ClaudeBot",
        "User-agent: Google-Extended",
        "User-agent: Applebot-Extended",
        "User-agent: CCBot",
        "User-agent: Meta-ExternalAgent",
        "Disallow: /",
        "Sitemap: https://brand.example/sitemap.xml",
        "",
      ].join("\n"),
    );

    const allowAll = robotsText({ ai: "allow" });
    expect(allowAll).not.toContain("Disallow: /");
    expect(allowAll).toContain(
      "User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nUser-agent: Applebot-Extended\nUser-agent: CCBot\nUser-agent: Meta-ExternalAgent\nAllow: /",
    );

    const disallowAll = robotsText({ ai: "disallow" });
    expect(disallowAll).toContain(
      "User-agent: OAI-SearchBot\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nDisallow: /",
    );
    expect(disallowAll).toContain(
      "User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nUser-agent: Applebot-Extended\nUser-agent: CCBot\nUser-agent: Meta-ExternalAgent\nDisallow: /",
    );

    const custom = robotsText({
      groups: [{ userAgent: "ExampleBot", allow: "/docs/", disallow: "/private/" }],
    });
    expect(custom).toBe("User-agent: *\nAllow: /\n\nUser-agent: ExampleBot\nAllow: /docs/\nDisallow: /private/\n");
  });

  it("lets custom groups override AI policy bots without duplicate User-agent blocks", () => {
    const overridden = robotsText({
      ai: "allow",
      groups: [{ userAgent: "gptbot", disallow: "/" }],
    });
    expect(overridden.match(/User-agent: gptbot/gi)).toHaveLength(1);
    expect(overridden).toContain("User-agent: gptbot\nDisallow: /");
    expect(overridden).toContain("User-agent: ClaudeBot\nUser-agent: Google-Extended");

    const allTrainingOverridden = robotsText({
      ai: "search-only",
      groups: [{ userAgent: AI_TRAINING_BOTS, allow: "/docs/" }],
    });
    expect(allTrainingOverridden).not.toContain("Disallow: /");
    expect(allTrainingOverridden).toContain("User-agent: GPTBot\nUser-agent: ClaudeBot");
  });

  it("repeats root allow and disallow in allowed AI groups and places extra under User-agent: *", () => {
    const allowAll = robotsText({
      ai: "allow",
      allow: ["/docs/", "/blog/"],
      disallow: ["/admin/", "/drafts/"],
      extra: "Crawl-delay: 5",
      sitemapUrl: "https://brand.example/sitemap.xml",
    });
    expect(allowAll).toBe(
      [
        "User-agent: *",
        "Allow: /docs/",
        "Allow: /blog/",
        "Disallow: /admin/",
        "Disallow: /drafts/",
        "Crawl-delay: 5",
        "",
        "User-agent: OAI-SearchBot",
        "User-agent: Claude-SearchBot",
        "User-agent: PerplexityBot",
        "Allow: /docs/",
        "Allow: /blog/",
        "Disallow: /admin/",
        "Disallow: /drafts/",
        "",
        "User-agent: GPTBot",
        "User-agent: ClaudeBot",
        "User-agent: Google-Extended",
        "User-agent: Applebot-Extended",
        "User-agent: CCBot",
        "User-agent: Meta-ExternalAgent",
        "Allow: /docs/",
        "Allow: /blog/",
        "Disallow: /admin/",
        "Disallow: /drafts/",
        "Sitemap: https://brand.example/sitemap.xml",
        "",
      ].join("\n"),
    );

    const searchOnly = robotsText({
      ai: "search-only",
      allow: "/docs/",
      disallow: "/admin/",
      extra: "Host: brand.example",
    });
    expect(searchOnly).toBe(
      [
        "User-agent: *",
        "Allow: /docs/",
        "Disallow: /admin/",
        "Host: brand.example",
        "",
        "User-agent: OAI-SearchBot",
        "User-agent: Claude-SearchBot",
        "User-agent: PerplexityBot",
        "Allow: /docs/",
        "Disallow: /admin/",
        "",
        "User-agent: GPTBot",
        "User-agent: ClaudeBot",
        "User-agent: Google-Extended",
        "User-agent: Applebot-Extended",
        "User-agent: CCBot",
        "User-agent: Meta-ExternalAgent",
        "Disallow: /",
        "",
      ].join("\n"),
    );
  });

  it("omits default Allow: / when disallow blocks root and skips empty userAgent groups", () => {
    expect(robotsText({ disallow: "/" })).toBe("User-agent: *\nDisallow: /\n");
    const blockedWithAi = robotsText({ disallow: "/", ai: "allow" });
    expect(blockedWithAi).not.toContain("Allow: /");
    expect(blockedWithAi).toContain("User-agent: *\nDisallow: /\n");
    expect(blockedWithAi).toContain(
      "User-agent: OAI-SearchBot\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nDisallow: /",
    );
    expect(blockedWithAi).toContain("User-agent: Meta-ExternalAgent\nDisallow: /\n");

    const skippedEmpty = robotsText({
      groups: [
        { userAgent: [], disallow: "/secret/" },
        { userAgent: "   ", allow: "/docs/" },
        { userAgent: "ExampleBot", disallow: "/private/" },
      ],
    });
    expect(skippedEmpty).toBe("User-agent: *\nAllow: /\n\nUser-agent: ExampleBot\nDisallow: /private/\n");
  });

  it("maps root markdown twin alternates under basePath to /index.md", () => {
    const slashed = localizedSitemap(
      [
        { path: "/", mdTwin: true },
        { path: "/docs/", mdTwin: true },
      ],
      locales,
      { url: "https://brand.example", baseLocale: "en", basePath: "/sub", trailingSlash: "always" },
    );
    expect(slashed).toContain('type="text/markdown" hreflang="en" href="https://brand.example/sub/index.md"');
    expect(slashed).toContain('type="text/markdown" hreflang="ar" href="https://brand.example/sub/ar.md"');
    expect(slashed).toContain('type="text/markdown" hreflang="en" href="https://brand.example/sub/docs.md"');
    expect(slashed).not.toContain("https://brand.example/sub.md");

    const bare = localizedSitemap([{ path: "/", mdTwin: true }], ["en"], {
      url: "https://brand.example",
      baseLocale: "en",
      basePath: "/sub/",
      trailingSlash: "never",
    });
    expect(bare).toContain('type="text/markdown" hreflang="en" href="https://brand.example/sub/index.md"');
  });
});

describe("localizedLinkHref", () => {
  const routing = { locales, baseLocale: "en", trailingSlash: "always" as const };

  it("prefixes a page path with the current locale", () => {
    expect(localizedLinkHref("/", "ar", routing)).toBe("/ar/");
    expect(localizedLinkHref("/docs", "ar", routing)).toBe("/ar/docs/");
    expect(localizedLinkHref("/docs", "en", routing)).toBe("/docs/");
    expect(localizedLinkHref("/docs?q=1#top", "ar", routing)).toBe("/ar/docs/?q=1#top");
    expect(localizedLinkHref("/docs", "ar", { ...routing, basePath: "/kit" })).toBe("/kit/ar/docs/");
    expect(localizedLinkHref("/kit/docs", "ar", { ...routing, basePath: "/kit" })).toBe("/kit/ar/docs/");
  });

  it("only applies the trailing slash in the base locale", () => {
    expect(localizedLinkHref("/docs", "en", { ...routing, basePath: "/kit" })).toBe("/docs/");
  });

  it("never prefixes twice", () => {
    expect(localizedLinkHref("/ar/docs", "ar", routing)).toBe("/ar/docs/");
    expect(localizedLinkHref("/kit/ar/docs", "ar", { ...routing, basePath: "/kit" })).toBe("/kit/ar/docs/");
  });

  it("leaves external, relative, hash and file links alone", () => {
    for (const href of [
      "https://example.com/docs",
      "//example.com/docs",
      "mailto:a@b.test",
      "#top",
      "docs",
      "/llms.txt",
      "/sitemap-index.xml",
      "/covers/a.png",
    ]) {
      expect(localizedLinkHref(href, "ar", routing)).toBe(href);
    }
  });
});
