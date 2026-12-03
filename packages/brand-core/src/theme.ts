// Theme runtime: one inline script in <head> keeps the page's color mode, with or
// without Astro's ClientRouter. Kit code talks to it through events, or through
// getTheme / setTheme / toggleTheme / onThemeChange below.
//
// Writes on <html>: the `dark` class (only that class), style.colorScheme and
// data-theme-mode. Opt-in DOM it keeps in step:
//   link[rel=icon][data-theme-favicon][data-dark][data-light]   href swapped
//   meta[name=theme-color][data-theme-color][data-dark][data-light]   content swapped
//   [data-theme-toggle]   aria-pressed ("true" when dark)
// Events on `document`: in "brand:theme-set" { mode }, out "brand:theme-change" { mode, resolved }.

export type ThemeMode = "dark" | "light" | "system"
export type ResolvedTheme = "dark" | "light"
export interface ThemeState {
  mode: ThemeMode
  resolved: ResolvedTheme
}
export interface ThemeConfig {
  /** localStorage key. Default "theme". */
  key?: string
  /** Mode when nothing valid is stored. Default "dark". */
  fallback?: ThemeMode
}

export const THEME_SET = "brand:theme-set"
export const THEME_CHANGE = "brand:theme-change"
export const themeDefaults = { key: "theme", fallback: "dark" } as const satisfies Required<ThemeConfig>

export type ThemeSetDetail = { mode: ThemeMode }
export type ThemeChangeDetail = ThemeState

/** What the runtime publishes on `window.__brandTheme`. */
export interface ThemeRuntime {
  key: string
  fallback: ThemeMode
  get(): ThemeState
}

type RuntimeWindow = Window & { __brandTheme?: ThemeRuntime }

export function parseThemeMode(value: unknown): ThemeMode | null {
  return value === "dark" || value === "light" || value === "system" ? value : null
}

export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  return mode === "system" ? (prefersDark ? "dark" : "light") : mode
}

/**
 * The runtime itself. It is serialized with `toString()` into an inline script,
 * so it must reference nothing outside its own body and stay ES2017-plain:
 * `var`, function expressions, index loops over NodeLists, no `?.` or `??`.
 */
export function themeRuntime(config: ThemeConfig): void {
  var w = window as unknown as RuntimeWindow
  var doc = document
  if (w.__brandTheme) return
  var valid = function (value: unknown): boolean {
    return value === "dark" || value === "light" || value === "system"
  }
  var key = (config && config.key) || "theme"
  var fallback = (config && valid(config.fallback) ? config.fallback : "dark") as ThemeMode
  var media = w.matchMedia ? w.matchMedia("(prefers-color-scheme: dark)") : null
  var read = function (): ThemeMode {
    try {
      var stored = w.localStorage.getItem(key)
      return (valid(stored) ? stored : fallback) as ThemeMode
      // oxlint-disable-next-line no-unused-vars -- a catch binding keeps the inline script ES2017
    } catch (_error) {
      return fallback
    }
  }
  var write = function (value: ThemeMode): void {
    try {
      w.localStorage.setItem(key, value)
      // oxlint-disable-next-line no-unused-vars -- a catch binding keeps the inline script ES2017
    } catch (_error) {
      // Private mode or blocked storage: the choice lasts for this page only.
    }
  }
  var mode = read()
  var resolved = function (): ResolvedTheme {
    if (mode !== "system") return mode
    return media ? (media.matches ? "dark" : "light") : fallback === "light" ? "light" : "dark"
  }
  var swap = function (target: Document, selector: string, attr: string, dark: boolean): void {
    var list = target.querySelectorAll(selector)
    for (var i = 0; i < list.length; i++) {
      var value = list[i].getAttribute(dark ? "data-dark" : "data-light")
      if (value && list[i].getAttribute(attr) !== value) list[i].setAttribute(attr, value)
    }
  }
  var paint = function (target: Document): void {
    var root = target && target.documentElement
    if (!root) return
    var current = resolved()
    var dark = current === "dark"
    root.classList.toggle("dark", dark)
    root.style.colorScheme = current
    root.setAttribute("data-theme-mode", mode)
    swap(target, "link[data-theme-favicon]", "href", dark)
    swap(target, "meta[data-theme-color]", "content", dark)
    var toggles = target.querySelectorAll("[data-theme-toggle]")
    for (var i = 0; i < toggles.length; i++) toggles[i].setAttribute("aria-pressed", dark ? "true" : "false")
  }
  var apply = function (): void {
    paint(doc)
    doc.dispatchEvent(new CustomEvent("brand:theme-change", { detail: { mode: mode, resolved: resolved() } }))
  }
  var observed: HTMLHeadElement | null = null
  var observer =
    typeof MutationObserver === "function"
      ? new MutationObserver(function () {
          paint(doc)
        })
      : null
  var watchHead = function (): void {
    if (!observer || !doc.head || observed === doc.head) return
    observer.disconnect()
    observed = doc.head
    observer.observe(observed, { childList: true })
  }

  w.__brandTheme = {
    key: key,
    fallback: fallback,
    get: function (): ThemeState {
      return { mode: mode, resolved: resolved() }
    },
  }

  doc.addEventListener("brand:theme-set", function (event: Event) {
    var detail = (event as CustomEvent<{ mode?: unknown }>).detail
    var next = detail && detail.mode
    if (!valid(next)) return
    mode = next as ThemeMode
    write(mode)
    apply()
  })
  doc.addEventListener("astro:before-swap", function (event: Event) {
    var next = (event as Event & { newDocument?: Document }).newDocument
    if (next) paint(next)
  })
  doc.addEventListener("astro:after-swap", function () {
    watchHead()
    apply()
  })
  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", function () {
      paint(doc)
    })
  }
  if (media) {
    var onSystem = function (): void {
      if (mode === "system") apply()
    }
    if (media.addEventListener) media.addEventListener("change", onSystem)
    else if (media.addListener) media.addListener(onSystem)
  }
  w.addEventListener("storage", function (event: StorageEvent) {
    if (event.key !== null && event.key !== key) return
    var next = (valid(event.newValue) ? event.newValue : fallback) as ThemeMode
    if (next === mode) return
    mode = next
    apply()
  })
  w.addEventListener("pageshow", function (event: PageTransitionEvent) {
    if (!event.persisted) return
    mode = read()
    apply()
  })

  watchHead()
  apply()
}

/** The inline script body: `(themeRuntime)(config);`. Put it in `<script is:inline>` first thing in <head>. */
export function themeInitScript(config: ThemeConfig = {}): string {
  const resolved = {
    key: config.key || themeDefaults.key,
    fallback: parseThemeMode(config.fallback) ?? themeDefaults.fallback,
  }
  const json = JSON.stringify(resolved).replace(/</g, "\\u003c")
  return `(${themeRuntime.toString()})(${json});`
}

const runtimeOf = (): ThemeRuntime | undefined => (typeof window === "undefined" ? undefined : (window as RuntimeWindow).__brandTheme)

/** Start the runtime with defaults when no inline script did. */
function ensureRuntime(): void {
  if (typeof window !== "undefined" && !runtimeOf()) themeRuntime(themeDefaults)
}

/** The current mode and what it resolves to. Reads the page when the runtime isn't installed; dark on the server. */
export function getTheme(): ThemeState {
  const runtime = runtimeOf()
  if (runtime) return runtime.get()
  if (typeof document === "undefined") return { mode: themeDefaults.fallback, resolved: "dark" }
  const root = document.documentElement
  const resolved: ResolvedTheme = root.classList.contains("dark") ? "dark" : "light"
  return { mode: parseThemeMode(root.getAttribute("data-theme-mode")) ?? resolved, resolved }
}

/** Ask the runtime to switch modes. It stores the choice and repaints. */
export function setTheme(mode: ThemeMode): void {
  if (typeof document === "undefined" || !parseThemeMode(mode)) return
  ensureRuntime()
  document.dispatchEvent(new CustomEvent<ThemeSetDetail>(THEME_SET, { detail: { mode } }))
}

/** Flip between dark and light from what the page shows now. Returns the new mode. */
export function toggleTheme(): ResolvedTheme {
  const next: ResolvedTheme = getTheme().resolved === "dark" ? "light" : "dark"
  setTheme(next)
  return next
}

/** Run `callback` on every theme change. Returns the unsubscribe function. */
export function onThemeChange(callback: (state: ThemeState) => void): () => void {
  if (typeof document === "undefined") return () => {}
  ensureRuntime()
  const listener = (event: Event) => callback((event as CustomEvent<ThemeChangeDetail>).detail)
  document.addEventListener(THEME_CHANGE, listener)
  return () => document.removeEventListener(THEME_CHANGE, listener)
}
