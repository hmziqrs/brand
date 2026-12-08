export type OgPage = { path: string; file: string; title: string; lede?: string };

export const ogPages: readonly OgPage[] = [
  { path: "/", file: "og.png", title: "Brand kit", lede: "One look for every hmziq site and app." },
  { path: "/recipe/", file: "og/recipe.png", title: "Recipe", lede: "The steps I took to make this kit with Claude." },
  { path: "/rules/", file: "og/rules.png", title: "Rules", lede: "The file every agent reads before it starts." },
  { path: "/stack/", file: "og/stack.png", title: "Stack", lede: "The tools I use now, and the ones I dropped." },
  { path: "/media/", file: "og/media.png", title: "Media", lede: "Logos, link images and the raw files for videos." },
  { path: "/promos/", file: "og/promos.png", title: "Promos", lede: "Ads for my products, from one JSON feed." },
  { path: "/tokens/", file: "og/tokens.png", title: "Tokens", lede: "Every type size, corner and space in use." },
];

export const ogImage = (path: string) => `/${ogPages.find((p) => p.path === path)?.file ?? "og.png"}`;
