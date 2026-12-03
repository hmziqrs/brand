/**
 * Vite plugins for any site on the kit, with or without the Astro integration
 * (copy-mode sites, SvelteKit, the kit's own apps):
 *
 * - `brandSite()` serves `virtual:hmziq/site` (the site config, icon info, core
 *   version) and the SSR-only `virtual:hmziq/icons-server`.
 * - `brandTextures()` swaps the eager shader poster module for the URL-only one
 *   and serves the textures under `<base>_brand/textures/` (`path` moves it).
 *
 * Vite stays a type-free peer here: the plugins are plain objects typed
 * structurally, so core never imports Vite at run time.
 */
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import { isAbsolute, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
// neutral-ignore-start: the deprecated roster-id shortcut reads the opt-in preset
import { hmziqSites } from "./presets/hmziq"

/** Deprecated: a roster id is the preset's site with that id. */
function rosterSiteSource(define: string, id: string): string | undefined {
  const entry = hmziqSites.find((e) => e.id === id)
  if (!entry) return undefined
  const preset = slash(join(core, "dist/presets/hmziq.js"))
  return `import { defineSite } from ${JSON.stringify(slash(define))};\nimport { hmziq } from ${JSON.stringify(preset)};\nconst site = defineSite({ preset: hmziq, ...${JSON.stringify({ id: entry.id, url: entry.href })} });\n`
}
// neutral-ignore-end

/** The default URL folder textures are served from, under the site base. `brandTextures({ path })` changes it. */
export const TEXTURES_PATH = "_brand/textures/"

/** A textures folder as a relative URL folder with one trailing slash: "_brand/textures/". */
export function texturesFolder(path: string = TEXTURES_PATH): string {
  const clean = path.trim().replace(/^\/+/, "").replace(/\/*$/, "/")
  if (clean === "/" || /(^|\/)\.\.?(\/|$)/.test(clean) || /[?#\\]/.test(clean)) throw new Error(`textures path "${path}" must be a plain folder like "_brand/textures/".`)
  return clean
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const SITE_ID = "virtual:hmziq/site"
const ICONS_ID = "virtual:hmziq/icons-server"
const POSTERS = "@hmziq/brand-core/shaders/posters"

const slash = (path: string): string => path.replace(/\\/g, "/")

/** Core's package folder, from dist/ (built) or src/ (tests run from source). */
function coreRoot(): string {
  let dir = fileURLToPath(new URL(".", import.meta.url))
  for (let i = 0; i < 4; i++) {
    const pkg = join(dir, "package.json")
    if (existsSync(pkg) && JSON.parse(readFileSync(pkg, "utf8")).name === "@hmziq/brand-core") return dir
    dir = resolve(dir, "..")
  }
  throw new Error("@hmziq/brand-core/vite: could not find the core package folder")
}

const core = coreRoot()

/** The folder holding the shader poster textures. */
export const texturesDir: string = join(core, "shader-textures")

/** Core's version, as package.json says. */
export const coreVersion: string = JSON.parse(readFileSync(join(core, "package.json"), "utf8")).version ?? "0.0.0"

/** Strict served-name check: lowercase words, an optional width, webp or png. */
const TEXTURE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|png)$/

let textureList: string[] | undefined

/** Every texture file name core ships, sorted. */
export function textureFiles(): string[] {
  textureList ??= existsSync(texturesDir) ? readdirSync(texturesDir).filter((name) => TEXTURE_NAME.test(name)).toSorted() : []
  return textureList
}

/** Whether `name` is a texture file core ships (no paths, no traversal). */
export function isTextureFile(name: string): boolean {
  return TEXTURE_NAME.test(name) && textureFiles().includes(name)
}

/**
 * Texture files for a list of preset ids or file names: a preset id gives every
 * size of that preset. Unknown entries are returned in `unknown`.
 */
export function texturesFor(list: readonly string[]): { files: string[]; unknown: string[] } {
  const all = textureFiles()
  const files = new Set<string>()
  const unknown: string[] = []
  for (const entry of list) {
    if (all.includes(entry)) {
      files.add(entry)
      continue
    }
    const sizes = all.filter((name) => name.startsWith(`${entry}-`) && /^-\d+\.webp$/.test(name.slice(entry.length)))
    if (sizes.length) sizes.forEach((name) => files.add(name))
    else unknown.push(entry)
  }
  return { files: [...files].toSorted(), unknown }
}

/**
 * The textures a built file names. HTML and CSS name them as
 * `<path><file>` (default `_brand/textures/<file>`). JavaScript that mentions the folder is treated as
 * building URLs itself: it returns the file names it spells out, or `"all"`
 * when it spells out none (the names are computed at run time).
 */
export function texturesInText(text: string, kind: "markup" | "script", path: string = TEXTURES_PATH): Set<string> | "all" {
  const found = new Set<string>()
  const folder = texturesFolder(path)
  if (!text.includes(folder.slice(0, -1))) return found
  const files = textureFiles()
  if (kind === "markup") {
    for (const match of text.matchAll(new RegExp(`${escapeRegExp(folder)}([a-z0-9-]+\\.(?:webp|png))`, "g"))) if (files.includes(match[1])) found.add(match[1])
    return found
  }
  for (const name of files) if (text.includes(name)) found.add(name)
  return found.size ? found : "all"
}

// Structural Vite types: enough for these plugins, assignable to Vite's own.
type Next = (error?: unknown) => void
interface DevServer {
  config: { base: string; logger: { warn(message: string): void } }
  middlewares: { use(handler: (req: IncomingMessage, res: ServerResponse, next: Next) => void): void }
}
interface ResolvedConfig {
  base: string
  root: string
  logger: { warn(message: string): void; info(message: string): void }
}
interface PluginEnvironment {
  name: string
  config?: { consumer?: "client" | "server" }
}
interface HookContext {
  environment?: PluginEnvironment
  warn(message: string): void
  error(message: string): never
  emitFile(file: { type: "asset"; fileName: string; source: Uint8Array | string }): string
}

/** The subset of Vite's Plugin these plugins use. */
export interface BrandVitePlugin {
  name: string
  enforce?: "pre" | "post"
  config?(): { define?: Record<string, string>; resolve?: { alias?: { find: RegExp; replacement: string }[] } }
  configResolved?(config: ResolvedConfig): void
  configureServer?(server: DevServer): void
  resolveId?(this: HookContext, id: string): string | null
  load?(this: HookContext, id: string, options?: { ssr?: boolean }): string | null
  generateBundle?(this: HookContext): void
}

/** Icon info the Astro integration resolves up front; other hosts let the module work it out. */
export interface ResolvedIcons {
  /** Absolute folder the pack is served from. */
  dir: string
  /** Files present in `dir`. */
  files: string[]
  /** Whether a light-mode favicon ships (bare marks only). */
  light: boolean
}

export interface BrandSiteOptions {
  /** Path to the site module (default export `defineSite(...)`), relative to `root`, or a roster id. */
  site?: string
  /** The project root `site` is relative to. */
  root: string
  /** The site base; only used for messages, the base itself comes from the config. */
  base?: string
  /** Icon info resolved by the caller. Omit to read the roster packs at run time. */
  icons?: ResolvedIcons | false
}

/** Core's rendered icon packs, by id (served only for a site whose own `family` lists its id, as the preset does). */
export const iconsDir: string = join(core, "icons")

/** Ids that have a pack in core, with whether each ships a light favicon. */
export function iconPacks(): Record<string, { files: string[]; light: boolean }> {
  const packs: Record<string, { files: string[]; light: boolean }> = {}
  if (!existsSync(iconsDir)) return packs
  for (const id of readdirSync(iconsDir)) {
    const dir = join(iconsDir, id)
    if (!statSync(dir).isDirectory()) continue
    const files = readdirSync(dir).filter((name) => !name.startsWith(".")).toSorted()
    packs[id] = { files, light: files.includes("favicon-light.svg") }
  }
  return packs
}

/** A roster id rather than a module path: no slash and no dot. */
export function isRosterId(site: string): boolean {
  return !/[/\\.]/.test(site)
}

function siteSource(options: BrandSiteOptions, warn: (message: string) => void): string {
  const define = join(core, "dist/site.js")
  if (!options.site || isRosterId(options.site)) {
    if (!existsSync(define)) throw new Error("@hmziq/brand-core/vite: core has no dist/site.js. Run the core build.")
    if (options.site) {
      const source = rosterSiteSource(define, options.site)
      if (!source) throw new Error(`brandSite: "${options.site}" is not a module path. Pass a path to a site module that default-exports defineSite(...).`)
      warn(`brandSite: a roster id ("${options.site}") is deprecated. Write a site module with defineSite({ preset, id, url }) and pass its path.`)
      return source
    }
    warn('brandSite: no `site` given, so the example site config is in use. Pass `site: "./src/site.ts"` (a module that default-exports defineSite(...)).')
    return `import { defineSite } from ${JSON.stringify(slash(define))};\nconst site = defineSite(${JSON.stringify({ id: "example", url: "https://example.com" })});\n`
  }
  const file = isAbsolute(options.site) ? options.site : resolve(options.root, options.site)
  if (!existsSync(file)) throw new Error(`brandSite: the site module ${file} does not exist.`)
  return [
    `import config from ${JSON.stringify(slash(file))};`,
    `if (!config || typeof config.link !== "function") throw new Error(${JSON.stringify(`${options.site} must default-export defineSite({...}) from @hmziq/brand-core/site.`)});`,
    "const site = config;",
    "",
  ].join("\n")
}

function iconsExpression(options: BrandSiteOptions): string {
  if (options.icons !== undefined) return JSON.stringify(options.icons ? { light: options.icons.light } : false)
  const packs = Object.fromEntries(Object.entries(iconPacks()).map(([id, pack]) => [id, pack.light]))
  // A custom folder's files are unknown here; the Astro integration resolves them.
  return `site.icons === false ? false : typeof site.icons === "object" ? { light: false } : site.entry && Object.hasOwn(${JSON.stringify(packs)}, site.id) ? { light: ${JSON.stringify(packs)}[site.id] } : false`
}

function iconsServerSource(options: BrandSiteOptions): string {
  if (options.icons !== undefined) {
    const icons = options.icons || { dir: null, files: [] }
    return `export const dir = ${JSON.stringify(icons.dir && slash(icons.dir))};\nexport const files = ${JSON.stringify(icons.files)};\n`
  }
  const packs = iconPacks()
  return [
    'import { existsSync, readdirSync } from "node:fs";',
    'import { resolve } from "node:path";',
    `import { site } from ${JSON.stringify(SITE_ID)};`,
    `const packs = ${JSON.stringify(Object.fromEntries(Object.entries(packs).map(([id, pack]) => [id, pack.files])))};`,
    `const custom = typeof site.icons === "object" && site.icons ? resolve(${JSON.stringify(slash(options.root))}, site.icons.dir) : null;`,
    `export const dir = site.icons === false ? null : custom ?? (site.entry && Object.hasOwn(packs, site.id) ? ${JSON.stringify(slash(iconsDir))} + "/" + site.id : null);`,
    "export const files = !dir ? [] : custom ? (existsSync(custom) ? readdirSync(custom).filter((f) => !f.startsWith(\".\")).sort() : []) : packs[site.id];",
    "",
  ].join("\n")
}

/**
 * Serves `virtual:hmziq/site` (`site`, `icons`, `version`) and the SSR-only
 * `virtual:hmziq/icons-server` (`dir`, `files`). With no `site` it serves the
 * example config and warns once.
 */
export function brandSite(options: BrandSiteOptions): BrandVitePlugin {
  let warned = false
  let logger: ResolvedConfig["logger"] | undefined
  const warn = (message: string) => {
    if (warned) return
    warned = true
    if (logger) logger.warn(message)
    else console.warn(message)
  }
  return {
    name: "hmziq:brand:site",
    enforce: "pre",
    configResolved(config) {
      logger = config.logger
    },
    resolveId(id) {
      if (id === SITE_ID || id === ICONS_ID) return `\0${id}`
      return null
    },
    load(id, loadOptions) {
      if (id === `\0${SITE_ID}`) {
        return `${siteSource(options, warn)}export { site };\nexport const icons = ${iconsExpression(options)};\nexport const version = ${JSON.stringify(coreVersion)};\n`
      }
      if (id === `\0${ICONS_ID}`) {
        const client = this.environment ? this.environment.config?.consumer === "client" || this.environment.name === "client" : loadOptions?.ssr === false
        if (client) this.error(`${ICONS_ID} reads the file system and is server only. Import it from an endpoint or a prerendered route, never from a client script.`)
        return iconsServerSource(options)
      }
      return null
    },
  }
}

export interface BrandTexturesOptions {
  /**
   * What to put in the client build: "all" textures (default), a list of preset
   * ids or file names, or false to emit none (the Astro integration copies the
   * ones the built pages name instead).
   */
  emit?: "all" | readonly string[] | false
  /** The URL folder under the base the textures are served from. Default "_brand/textures/". */
  path?: string
}

const contentType = (name: string): string => (name.endsWith(".png") ? "image/png" : "image/webp")

/**
 * Points `@hmziq/brand-core/shaders/posters` at the URL-only module and serves
 * `<base><path><file>` in dev (`path` default `_brand/textures/`). `emit`
 * decides which textures the client build writes.
 */
export function brandTextures(options: BrandTexturesOptions = {}): BrandVitePlugin {
  const emit = options.emit ?? "all"
  const TEXTURES_PATH = texturesFolder(options.path)
  const lazy = slash(join(core, "shader-posters-lazy.js"))
  return {
    name: "hmziq:brand:textures",
    enforce: "pre",
    config() {
      return {
        define: { __BRAND_TEXTURES_PATH__: JSON.stringify(TEXTURES_PATH) },
        resolve: { alias: [{ find: /^@hmziq\/brand-core\/shaders\/posters$/, replacement: lazy }] },
      }
    },
    resolveId(id) {
      return id === POSTERS ? lazy : null
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? "").replace(/[?#].*$/, "")
        const at = pathname.lastIndexOf(`/${TEXTURES_PATH}`)
        if (at === -1) return next()
        // Only directly under the root or the base: nothing deeper.
        const prefix = pathname.slice(0, at + 1)
        if (prefix !== "/" && prefix !== (server.config.base || "/").replace(/\/?$/, "/")) return next()
        let name: string
        try {
          name = decodeURIComponent(pathname.slice(at + 1 + TEXTURES_PATH.length))
        } catch {
          name = ""
        }
        if (!isTextureFile(name)) {
          res.statusCode = 404
          res.end("Not found")
          return
        }
        res.setHeader("Content-Type", contentType(name))
        res.setHeader("Cache-Control", "no-cache")
        createReadStream(join(texturesDir, name)).pipe(res)
      })
    },
    generateBundle() {
      if (emit === false) return
      const env = this.environment
      if (env && env.name !== "client" && env.config?.consumer !== "client") return
      let files = textureFiles()
      if (emit !== "all") {
        const picked = texturesFor(emit)
        if (picked.unknown.length) this.warn(`brandTextures: no texture for ${picked.unknown.join(", ")}`)
        files = picked.files
      }
      for (const name of files) this.emitFile({ type: "asset", fileName: `${TEXTURES_PATH}${name}`, source: readFileSync(join(texturesDir, name)) })
    },
  }
}
