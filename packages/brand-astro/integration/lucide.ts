import { brandLucide, loadLucideIcons as loadCoreLucideIcons, rewriteLucideImports } from "@hmziqrs/brand-core/vite";
import { kitRoot } from "./paths.ts";
import type { VitePlugin } from "./types.ts";

export { rewriteLucideImports };

export function loadLucideIcons(root: string): Map<string, string> {
  return loadCoreLucideIcons("@lucide/astro", [root, kitRoot]);
}

export function lucidePlugin({ root }: { root: string }): VitePlugin {
  return {
    ...brandLucide({ root, extraRoots: [kitRoot], packages: ["@lucide/astro", "@lucide/svelte"] }),
    name: "hmziq:brand:lucide",
  };
}
