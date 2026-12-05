/**
 * The site config: one object every kit piece reads its defaults from (the
 * header, the footer, the head tags, the byline, topic colors). astro.config.ts
 * hands this file to `brand({ site: "./src/site.ts" })`. Props on a piece
 * always win over it. Every word here is example copy to replace.
 */
import { defineSite } from "@hmziq/brand-core/site";

export default defineSite({
  id: "example",
  url: "https://example.com",
  name: "example",
  wordmark: "example",
  maker: "by Example author",
  tagline: "Example tagline: one sentence on what the project does. Replace it with your own.",
  description: "The Astro starter: the theme, the brand kit, a product landing page and the content pages.",
  nav: [
    { label: "Docs", href: "/docs" },
    { label: "Blog", href: "/blog" },
    { label: "Pricing", href: "/pricing" },
    { label: "Changelog", href: "/changelog" },
    { label: "FAQ", href: "/faq" },
  ],
  cta: { label: "Get started", href: "/docs/installation" },
  github: "https://github.com",
  footer: {
    variant: "columns",
    columns: [
      {
        title: "Docs",
        links: [
          { label: "Introduction", href: "/docs/introduction" },
          { label: "Installation", href: "/docs/installation" },
          { label: "Quick start", href: "/docs/quick-start" },
          { label: "Pricing", href: "/pricing" },
        ],
      },
      {
        title: "Project",
        links: [
          { label: "Changelog", href: "/changelog", tag: "New" },
          { label: "Blog", href: "/blog" },
          { label: "FAQ", href: "/faq" },
          { label: "About", href: "/about" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Privacy", href: "/privacy" },
          { label: "Terms", href: "/terms" },
          { label: "Contact", href: "/contact" },
        ],
      },
    ],
  },
  socials: [
    { platform: "github", href: "https://github.com/example" },
    { platform: "x", href: "https://x.com/example", handle: "example" },
    { platform: "linkedin", href: "https://www.linkedin.com/in/example" },
  ],
  author: {
    name: "Example author",
    symbol: "Ex",
    href: "/about",
    socials: [
      { platform: "github", href: "https://github.com/example" },
      { platform: "x", href: "https://x.com/example" },
    ],
  },
  // The topic colors, pinned so a new topic never shifts the others. Topics not listed get one by hash.
  topics: { tones: { Engineering: "teal", Design: "purple", Notes: "pink", "Deep dive": "teal" } },
  og: { image: { src: "/og.png", width: 1200, height: 630, alt: "example: the Astro starter" } },
  // The starter's own example icon pack (Paperplane, "Pp"), served by the integration at the site base.
  // `bun run new-project` renders the new project's pack.
  icons: { dir: "./icons" },
});
