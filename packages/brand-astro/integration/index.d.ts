import type { AstroConfig, AstroIntegration, AstroIntegrationLogger, HookParameters } from "astro";
import type { Site } from "@hmziq/brand-core/site";

export interface BrandOptions {
  /** Path to the site module (default export `defineSite({...})`), relative to the project root. A bare roster id is deprecated. */
  site: string;
  /** Default true: core's four rehype plugins on Astro's unified() processor; Astro's highlighter off. */
  markdown?: boolean;
  /** Default true: Onest and JetBrains Mono load from #brand/styles/index.css. False leaves the faces to the site. */
  fonts?: boolean;
  /** Default true: add @tailwindcss/vite when the config has no Tailwind plugin. */
  tailwind?: boolean;
  /** Default "auto": Tailwind scans only the kit and core files the site uses. "all" scans the whole kit and core. */
  css?: "auto" | "all";
  /**
   * Import prefixes the Tailwind source scan follows besides `#brand/` and `@hmziq/`, each with the
   * folder it stands for (relative to the project root), such as `{ "$brand": "./vendor/brand/packages/brand-astro/src" }`.
   * A Vite `resolve.alias` that points into the kit or core is followed without this.
   */
  aliases?: Readonly<Record<string, string>>;
  /** Default "auto": copy only the shader textures built pages name. "all", or a list of preset ids or file names to add. */
  textures?: "auto" | "all" | readonly string[];
  /** The URL folder under the base the shader textures are served from. Default "_brand/textures/". */
  texturesPath?: string;
  /** Default true: serve the icon pack (favicons, touch icons, web manifest) at the site base. */
  icons?: boolean;
  /** Default "warn": run the brand rules on built pages with @hmziq/brand-check, when installed. */
  check?: false | "warn" | "error";
  /** Add-ons that hook into the integration, such as an OG card renderer. */
  extensions?: readonly BrandExtension[];
}

/** Options after defaults. */
export interface ResolvedBrandOptions {
  site?: string;
  markdown: boolean;
  fonts: boolean;
  tailwind: boolean;
  css: "auto" | "all";
  aliases: Readonly<Record<string, string>>;
  textures: "auto" | "all" | readonly string[];
  texturesPath: string;
  icons: boolean;
  check: false | "warn" | "error";
  extensions: readonly BrandExtension[];
}

export interface BrandSetupContext {
  /** The loaded site config; null when it could not be loaded at config time. */
  site: Site | null;
  config: AstroConfig;
  command: HookParameters<"astro:config:setup">["command"];
  options: ResolvedBrandOptions;
  /** The integration's codegen folder (`.astro/integrations/...`). */
  codegenDir: URL;
  logger: AstroIntegrationLogger;
  /** Adds a file Tailwind should scan for classes (absolute, or relative to the project root). */
  addSource(path: string): void;
  /** Adds a Vite plugin next to the brand's own. */
  addVitePlugin(plugin: unknown): void;
  injectRoute: HookParameters<"astro:config:setup">["injectRoute"];
}

export interface BrandBuildDoneContext {
  site: Site | null;
  config: AstroConfig;
  options: ResolvedBrandOptions;
  /** The build output folder. */
  dir: URL;
  pages: { pathname: string }[];
  logger: AstroIntegrationLogger;
}

export interface BrandExtension {
  name: string;
  hooks: {
    "brand:setup"?: (context: BrandSetupContext) => void | Promise<void>;
    "brand:build:done"?: (context: BrandBuildDoneContext) => void | Promise<void>;
  };
}

/** The brand kit for an Astro site: site config, base, Tailwind sources, Markdown, icons, textures and the built-page check. */
export default function brand(options: BrandOptions): AstroIntegration;
