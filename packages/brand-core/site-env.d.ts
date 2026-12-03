// Types for the virtual modules the brand site plugin serves (`brandSite()` in
// @hmziq/brand-core/vite, wrapped by the Astro integration). The integration
// injects this file; other setups add it to tsconfig `types` or a reference.

declare module "virtual:hmziq/site" {
  /** The site config: the default export of the site module, or a roster id's defaults. */
  export const site: import("@hmziq/brand-core/site").Site
  /** The served icon pack, and whether it has a light favicon; false when icons are off. */
  export const icons: { light: boolean } | false
  /** The brand kit's version. */
  export const version: string
}

/** Server only: where the icon pack lives on disk and its files. */
declare module "virtual:hmziq/icons-server" {
  export const dir: string | null
  export const files: string[]
}
