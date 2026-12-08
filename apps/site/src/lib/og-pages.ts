export type OgPage = { path: string; file: string; title: string; lede?: string };

export const ogPages: readonly OgPage[] = [
  { path: "/", file: "og.png", title: "No more slop.", lede: "The kit my AI agents build my sites from." },
  { path: "/recipe/", file: "og/recipe.png", title: "How to build your own brand kit." },
  { path: "/rules/", file: "og/rules.png", title: "The rules I give every agent." },
  { path: "/stack/", file: "og/stack.png", title: "What I use now." },
  { path: "/media/", file: "og/media.png", title: "The raw files for every video." },
  { path: "/promos/", file: "og/promos.png", title: "Ads for my own products." },
  { path: "/tokens/", file: "og/tokens.png", title: "Every token in use." },
];

export const ogImage = (path: string) => `/${ogPages.find((p) => p.path === path)?.file ?? "og.png"}`;
