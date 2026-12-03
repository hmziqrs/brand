import { describe, expect, it } from "vitest"
import { blogPosting, breadcrumbList, organization, person, serializeJsonLd, webSite } from "../src/structured-data"

describe("structured data", () => {
  it("adds @context to every top-level node", () => {
    for (const node of [
      webSite({ name: "Blog", url: "https://blog.hmziq.rs/" }),
      person({ name: "hmziq" }),
      organization({ name: "freeoxide", logo: "https://freeoxide.com/icon-512.png" }),
      breadcrumbList([{ name: "Home", url: "https://a.test/" }]),
      blogPosting({ headline: "Post", url: "https://a.test/p", datePublished: "2026-01-02" }),
    ]) {
      expect(node["@context"]).toBe("https://schema.org")
    }
  })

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
    })
    expect(node).toMatchObject({
      "@type": "BlogPosting",
      headline: "Hello",
      mainEntityOfPage: { "@type": "WebPage", "@id": "https://blog.hmziq.rs/hello" },
      datePublished: "2026-01-02T00:00:00.000Z",
      dateModified: "2026-01-02T00:00:00.000Z",
      author: { "@type": "Person", name: "hmziq", sameAs: ["https://x.com/hmziqrs"] },
      publisher: { "@type": "Organization", logo: { "@type": "ImageObject", url: "https://blog.hmziq.rs/icon-512.png" } },
      keywords: "rust, astro",
    })
    expect((node.author as Record<string, unknown>)["@context"]).toBeUndefined()
  })

  it("numbers breadcrumbs from 1", () => {
    const node = breadcrumbList([
      { name: "Home", url: "https://a.test/" },
      { name: "Post", url: "https://a.test/p" },
    ])
    expect(node.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://a.test/" },
      { "@type": "ListItem", position: 2, name: "Post", item: "https://a.test/p" },
    ])
  })

  it("serializes safely for a script tag", () => {
    const out = serializeJsonLd({ text: "</script><!-- \u2028 \u2029" })
    expect(out).not.toContain("<")
    expect(out).not.toContain("\u2028")
    expect(out).not.toContain("\u2029")
    expect(out).toContain("\\u003c/script>")
    expect(JSON.parse(out)).toEqual({ text: "</script><!-- \u2028 \u2029" })
  })
})
