import { ogPathFor } from "@hmziqrs/brand-core/og";

export type OgPage = { path: string; file: string; title: string; lede?: string };

export const ogPages: readonly OgPage[] = [
  { path: "/", file: "og.png", title: "Brand kit", lede: "One look for every hmziq site and app." },
  { path: "/recipe/", file: "og/recipe.png", title: "Recipe", lede: "The steps I took to make this kit with Claude." },
  { path: "/rules/", file: "og/rules.png", title: "Rules", lede: "A short file of rules. The rest are checks." },
  { path: "/stack/", file: "og/stack.png", title: "Stack", lede: "The tools I use now, and the ones I dropped." },
  {
    path: "/icons/",
    file: "og/icons.png",
    title: "Icon generator",
    lede: "Social avatars, rounded brand tiles, and favicon packs.",
  },
  { path: "/media/", file: "og/media.png", title: "Media", lede: "Logos, link images and the raw files for videos." },
  { path: "/promos/", file: "og/promos.png", title: "Promos", lede: "Ads for my products, from one JSON feed." },
  { path: "/tokens/", file: "og/tokens.png", title: "Tokens", lede: "Every type size, corner and space in use." },
  {
    path: "/changelog/",
    file: "og/changelog.png",
    title: "Changelog",
    lede: "Every release of the kit, newest first.",
  },
];

export const ogImage = (path: string) => ogPathFor(/^\/404\/?$/.test(path) ? "/" : path);
