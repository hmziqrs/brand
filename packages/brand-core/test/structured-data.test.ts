import { describe, expect, it } from "vitest";
import {
  blog,
  blogPosting,
  breadcrumbList,
  collectionPage,
  organization,
  person,
  serializeJsonLd,
  webSite,
} from "../src/structured-data";

describe("structured data", () => {
  it("adds @context to every top-level node", () => {
    for (const node of [
      webSite({ name: "Blog", url: "https://blog.hmziq.rs/" }),
      person({ name: "hmziq" }),
      organization({ name: "freeoxide", logo: "https://freeoxide.com/icon-512.png" }),
      breadcrumbList([{ name: "Home", url: "https://a.test/" }]),
      blogPosting({ headline: "Post", url: "https://a.test/p", datePublished: "2026-01-02" }),
    ]) {
      expect(node["@context"]).toBe("https://schema.org");
    }
  });

  it("builds a BlogPosting", () => {
    const node = blogPosting({
      headline: "Hello",
      url: "https://blog.hmziq.rs/hello",
      description: "First",
      image: "https://blog.hmziq.rs/hello.png",
      datePublished: new Date("2026-01-02T00:00:00Z"),
      author: { name: "hmziq", url: "https://hmziq.rs", sameAs: ["https://x.com/hmziqrs"] },
      publisher: { name: "Blog", logo: "https://blog.hmziq.rs/icon-512.png" },
      publisherType: "organization",
      keywords: ["rust", "astro"],
    });
    expect(node).toMatchObject({
      "@type": "BlogPosting",
      headline: "Hello",
      mainEntityOfPage: { "@type": "WebPage", "@id": "https://blog.hmziq.rs/hello" },
      datePublished: "2026-01-02T00:00:00.000Z",
      dateModified: "2026-01-02T00:00:00.000Z",
      author: { "@type": "Person", name: "hmziq", sameAs: ["https://x.com/hmziqrs"] },
      publisher: {
        "@type": "Organization",
        logo: { "@type": "ImageObject", url: "https://blog.hmziq.rs/icon-512.png" },
      },
      keywords: "rust, astro",
    });
    expect((node.author as Record<string, unknown>)["@context"]).toBeUndefined();
  });

  it("numbers breadcrumbs from 1", () => {
    const node = breadcrumbList([
      { name: "Home", url: "https://a.test/" },
      { name: "Post", url: "https://a.test/p" },
    ]);
    expect(node.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://a.test/" },
      { "@type": "ListItem", position: 2, name: "Post", item: "https://a.test/p" },
    ]);
  });

  it("serializes safely for a script tag", () => {
    const out = serializeJsonLd({ text: "</script><!-- \u2028 \u2029" });
    expect(out).not.toContain("<");
    expect(out).not.toContain("\u2028");
    expect(out).not.toContain("\u2029");
    expect(out).toContain("\\u003c/script>");
    expect(JSON.parse(out)).toEqual({ text: "</script><!-- \u2028 \u2029" });
  });
});

describe("blog, collection pages and isPartOf", () => {
  it("links a BlogPosting to its blog", () => {
    const node = blogPosting({
      headline: "Post",
      url: "https://a.test/blog/p",
      datePublished: "2026-01-02",
      isPartOf: { url: "https://a.test/blog/", name: "Notes" },
    });
    expect(node.isPartOf).toEqual({
      "@type": "Blog",
      "@id": "https://a.test/blog/",
      url: "https://a.test/blog/",
      name: "Notes",
    });
    expect(
      blogPosting({
        headline: "Post",
        url: "https://a.test/p",
        datePublished: "2026-01-02",
        isPartOf: "https://a.test/",
      }).isPartOf,
    ).toEqual({
      "@type": "Blog",
      "@id": "https://a.test/",
      url: "https://a.test/",
    });
    expect(blogPosting({ headline: "Post", url: "https://a.test/p", datePublished: "2026-01-02" })).not.toHaveProperty(
      "isPartOf",
    );
  });

  it("builds a Blog with its posts", () => {
    const node = blog({
      name: "Notes",
      url: "https://a.test/blog/",
      description: "Notes from building software.",
      author: { name: "hmziq" },
      isPartOf: { url: "https://a.test/", name: "A" },
      posts: [
        {
          headline: "One",
          url: "https://a.test/blog/one",
          datePublished: "2026-01-02",
          isPartOf: "https://a.test/blog/",
        },
      ],
    });
    expect(node).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": "https://a.test/blog/",
      name: "Notes",
      author: { "@type": "Person", name: "hmziq" },
      isPartOf: { "@type": "WebSite", "@id": "https://a.test/", name: "A" },
    });
    const posts = node.blogPost as Record<string, unknown>[];
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({
      "@type": "BlogPosting",
      headline: "One",
      datePublished: "2026-01-02T00:00:00.000Z",
    });
    expect(posts[0]).not.toHaveProperty("@context");
    expect(posts[0]).not.toHaveProperty("isPartOf");
    expect(blog({ name: "Empty", url: "https://a.test/" })).toEqual({
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": "https://a.test/",
      name: "Empty",
      url: "https://a.test/",
    });
  });

  it("builds a CollectionPage with an item list and breadcrumbs", () => {
    const node = collectionPage({
      name: "Rust",
      url: "https://a.test/tags/rust/",
      isPartOf: { url: "https://a.test/blog/", type: "Blog" },
      breadcrumb: [
        { name: "Home", url: "https://a.test/" },
        { name: "Rust", url: "https://a.test/tags/rust/" },
      ],
      items: [
        { name: "One", url: "https://a.test/one" },
        { name: "Two", url: "https://a.test/two" },
      ],
    });
    expect(node).toMatchObject({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": "https://a.test/tags/rust/",
      isPartOf: { "@type": "Blog", "@id": "https://a.test/blog/" },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { position: 1, name: "Home" },
          { position: 2, name: "Rust" },
        ],
      },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: 2,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "One", url: "https://a.test/one" },
          { "@type": "ListItem", position: 2, name: "Two", url: "https://a.test/two" },
        ],
      },
    });
    expect(collectionPage({ name: "All", url: "https://a.test/all" })).not.toHaveProperty("mainEntity");
    expect(collectionPage({ name: "All", url: "https://a.test/all", breadcrumb: [] })).not.toHaveProperty("breadcrumb");
  });
});
