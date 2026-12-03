/**
 * brand.hmziq.rs's site config: every kit piece reads its defaults from here
 * (the header, the footer, the head tags). astro.config.ts hands this file to
 * `brand({ site: "./src/site.ts" })`. The icons are the hmziq pack, served by
 * the integration.
 */
import { defineSite } from "@hmziq/brand-core/site";
import { hmziq } from "@hmziq/brand-core/presets/hmziq";
import { links } from "./lib/links";

const pages = [
  { label: "Recipe", href: "/recipe/" },
  { label: "Rules", href: "/rules/" },
  { label: "Stack", href: "/stack/" },
  { label: "Media", href: "/media/" },
  { label: "Promos", href: "/promos/" },
];

export default defineSite({
  // The owner's identity (family row, author, signature) comes from the preset; the kit's own site shows no credit.
  preset: hmziq,
  credit: false,
  id: "hmziq",
  url: "https://brand.hmziq.rs",
  name: "hmziq brand",
  shortName: "hmziq",
  wordmark: "hmziq",
  maker: "brand",
  description: "The hmziq brand: one look for every hmziq site and app, and the kit that builds it.",
  nav: pages,
  cta: { label: "Build your own", href: "/recipe/" },
  github: links.github,
  footer: {
    columns: [
      { title: "This site", links: pages },
      {
        title: "The kit",
        links: [
          { label: "Components", href: links.pieces },
          { label: "Rules file", href: links.rules },
          { label: "Source", href: links.github },
        ],
      },
    ],
  },
  socials: [
    { platform: "github", href: "https://github.com/hmziqrs" },
    { platform: "x", href: "https://x.com/hmziqrs" },
  ],
  og: { image: { src: "/og.png", width: 1200, height: 630, alt: "hmziq brand" } },
});
