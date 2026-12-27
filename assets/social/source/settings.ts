import type { SignedCard } from "./signed.ts";
import { siteCovers } from "./site-cover.ts";

export const sizes = {
  og: { width: 1200, height: 630 },
  xCard: { width: 1200, height: 675 },
  cover: { width: 1200, height: 675 },
  blogOg: { width: 1200, height: 630 },
  avatar: 400,
  xHeader: { width: 1500, height: 500 },
  linkedinBackground: { width: 1584, height: 396 },
  facebookCover: { width: siteCovers.facebook.width, height: siteCovers.facebook.height },
  githubPreview: { width: 1280, height: 640 },
  thumbnail: { width: 3840, height: 2160 },
} as const;

export const settings = {
  sizes,
  fonts: ["onest-latin-400-normal.ttf", "onest-latin-500-normal.ttf", "onest-latin-600-normal.ttf"],
  headlines: {
    hmziq: "I build apps for phones, computers, the web and the terminal.",
    blog: "Notes from building software.",
    labs: "Experiments, in the open.",
    freeoxide: "Free Rust tools, finished before they ship.",
    "gpui-starter": "Start your desktop app with the boring parts done.",
    "gpui-query": "Load data in GPUI apps without writing the plumbing.",
    "claude-multi": "Use Claude Code with any AI provider.",
    oxlabs: "Web, mobile and desktop apps, built and shipped by a small team.",
  } as Record<string, string>,
  samplePost: { title: "A cover for every post", date: "1 October 2026" },
  samplePage: {
    title: "About",
    lede: "Building software for 9 years. Writing about the things I build, break, and fix.",
    path: "/about",
  },
  sampleVideo: { title: "A thumbnail for every video" },
  github: [
    {
      id: "brand",
      repo: "hmziqrs/brand",
      card: {
        site: { name: "hmziq", byline: "brand", symbol: "Hq", host: "brand.hmziq.rs" },
        title: "Brand kit",
        lede: "One look for every hmziq site and app.",
        path: "",
        rings: "Brand kit",
      },
    },
    { id: "claude-multi", repo: "hmziqrs/claude-multi" },
    { id: "freeoxide", repo: null },
    { id: "gpui-starter", repo: null },
    { id: "gpui-query", repo: null },
  ] as { id: string; repo: string | null; card?: Omit<SignedCard, "width" | "height"> }[],
  accounts: {
    github: "hmziqrs",
    x: "hmziqrs",
    linkedin: "in/hmziqrs",
  },
};
