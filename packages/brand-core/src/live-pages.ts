import type { LiveTileKind } from "./live.ts";
export type LivePageVariant = "overview" | "product" | "workspace" | "studio";
export type LivePageLink = { label: string; href: string; value: LivePageVariant; target?: "_top" };
export const livePageLinks: readonly LivePageLink[] = [
  { label: "Live cards", href: "/live", value: "overview" },
  { label: "Product page", href: "/live/product", value: "product" },
  { label: "Workspace", href: "/live/workspace", value: "workspace" },
  { label: "Release studio", href: "/live/studio", value: "studio" },
];

export type LivePageTile = { kind: LiveTileKind; cols: 2 | 3 | 4; wide?: boolean };
export const livePageCompositions: Readonly<Record<LivePageVariant, readonly LivePageTile[]>> = {
  overview: [
    { kind: "downloads", cols: 4 },
    { kind: "build", cols: 2 },
    { kind: "links", cols: 2 },
    { kind: "presence", cols: 2 },
    { kind: "sync", cols: 2 },
  ],
  product: [
    { kind: "downloads", cols: 4 },
    { kind: "build", cols: 2 },
    { kind: "links", cols: 3 },
    { kind: "sync", cols: 3 },
  ],
  workspace: [
    { kind: "presence", cols: 3 },
    { kind: "links", cols: 3 },
    { kind: "sync", cols: 4 },
    { kind: "build", cols: 2 },
  ],
  studio: [
    { kind: "build", cols: 4, wide: true },
    { kind: "downloads", cols: 2 },
    { kind: "sync", cols: 3 },
    { kind: "presence", cols: 3 },
  ],
};
export const livePageTitles: Readonly<Record<LivePageVariant, string>> = {
  overview: "Live Bento cards",
  product: "Your product, in motion.",
  workspace: "A workspace that stays current.",
  studio: "Follow the next release.",
};
export const livePageCarouselTiles = [
  { preset: "showcase", label: "Product preview", cols: 4, interval: 7500 },
  { preset: "words", label: "Typography", cols: 2, interval: 8500 },
  { preset: "materials", label: "Material study", cols: 3, interval: 9000 },
  { preset: "gallery", label: "Screen gallery", cols: 3, interval: 6500 },
] as const;
