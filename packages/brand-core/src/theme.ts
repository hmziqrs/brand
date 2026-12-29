import { BRAND_EVENTS } from "./events.ts";
export type ThemeMode = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";
export interface ThemeState {
  mode: ThemeMode;
  resolved: ResolvedTheme;
}
export interface ThemeConfig {
  key?: string;
  fallback?: ThemeMode;
}

export const THEME_SET = "brand:theme-set";
export const THEME_CHANGE = "brand:theme-change";
export const themeDefaults = { key: "theme", fallback: "dark" } as const satisfies Required<ThemeConfig>;

export type ThemeSetDetail = { mode: ThemeMode };
export type ThemeChangeDetail = ThemeState;

export interface ThemeRuntime {
  key: string;
  fallback: ThemeMode;
  get(): ThemeState;
}

type RuntimeWindow = Window & { __brandTheme?: ThemeRuntime };

export function parseThemeMode(value: unknown): ThemeMode | null {
  return value === "dark" || value === "light" || value === "system" ? value : null;
}

export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  return mode === "system" ? (prefersDark ? "dark" : "light") : mode;
}

const THEME_RUNTIME = `function themeRuntime(config) {var w=window,d=document;if(w.__brandTheme)return;var V=function(v){return v==="dark"||v==="light"||v==="system";},k=config&&config.key?config.key:"theme",fb=config&&V(config.fallback)?config.fallback:"dark",m=w.matchMedia?w.matchMedia("(prefers-color-scheme: dark)"):null,R=function(){try{var s=w.localStorage.getItem(k);return V(s)?s:fb;}catch(e){return fb;}},W=function(v){try{w.localStorage.setItem(k,v);}catch(e){}},mode=R(),res=function(){return mode!=="system"?mode:m?(m.matches?"dark":"light"):fb==="light"?"light":"dark";},sw=function(t,sel,a,dk){var l=t.querySelectorAll(sel),i=0,it,v;for(;i<l.length;i++){it=l[i];if(!it)continue;v=it.getAttribute(dk?"data-dark":"data-light");if(v&&it.getAttribute(a)!==v)it.setAttribute(a,v);}},swH=function(t,dk){sw(t,"link[data-theme-favicon]","href",dk);sw(t,"meta[data-theme-color]","content",dk);},pt=function(t){var r=t&&t.documentElement;if(!r)return;var c=res(),dk=c==="dark",p=dk?"true":"false",tg,i=0,it;if(r.classList.contains("dark")!==dk)r.classList.toggle("dark",dk);if(r.style.colorScheme!==c)r.style.colorScheme=c;if(r.getAttribute("data-theme-mode")!==mode)r.setAttribute("data-theme-mode",mode);swH(t,dk);tg=t.querySelectorAll("[data-theme-toggle]");for(;i<tg.length;i++){it=tg[i];if(it&&it.getAttribute("aria-pressed")!==p)it.setAttribute("aria-pressed",p);}},ap=function(){pt(d);d.dispatchEvent(new CustomEvent("brand:theme-change",{detail:{mode:mode,resolved:res()}}));},obs=null,mo=typeof MutationObserver==="function"?new MutationObserver(function(ms){var dk=res()==="dark",i=0,j,ns,n;for(;i<ms.length;i++){ns=ms[i].addedNodes;for(j=0;j<ns.length;j++){n=ns[j];if(n&&n.nodeType===1&&(n.hasAttribute("data-theme-favicon")||n.hasAttribute("data-theme-color"))){swH(d,dk);return;}}}}):null,wh=function(){if(!mo||!d.head||obs===d.head)return;mo.disconnect();obs=d.head;mo.observe(obs,{childList:true});};w.__brandTheme={key:k,fallback:fb,get:function(){return{mode:mode,resolved:res()};}};d.addEventListener("brand:theme-set",function(e){var nx=e.detail&&e.detail.mode;if(!V(nx))return;mode=nx;W(mode);ap();});d.addEventListener("astro:before-swap",function(e){if(e.newDocument)pt(e.newDocument);});d.addEventListener("astro:after-swap",function(){wh();ap();});if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",function(){pt(d);});if(m){var os=function(){if(mode==="system")ap();};if(m.addEventListener)m.addEventListener("change",os);else if(m.addListener)m.addListener(os);}w.addEventListener("storage",function(e){if(e.key!==null&&e.key!==k)return;var nx=R();if(nx===mode)return;mode=nx;ap();});w.addEventListener("pageshow",function(e){if(!e.persisted)return;mode=R();ap();});wh();ap();}`;

export function themeRuntime(config: ThemeConfig): void {
  installRuntime(config);
}

export function themeInitScript(config: ThemeConfig = {}): string {
  const resolved = {
    key: config.key !== undefined && config.key !== "" ? config.key : themeDefaults.key,
    fallback: parseThemeMode(config.fallback) ?? themeDefaults.fallback,
  };
  const json = JSON.stringify(resolved).replace(/</g, "\\u003c");
  return `(${THEME_RUNTIME})(${json});`;
}

function installRuntime(config: ThemeConfig): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const w = window as RuntimeWindow;
  if (w.__brandTheme) return;
  const doc = document;
  const key = config.key !== undefined && config.key !== "" ? config.key : themeDefaults.key;
  const fallback = parseThemeMode(config.fallback) ?? themeDefaults.fallback;
  const media = typeof w.matchMedia === "function" ? w.matchMedia("(prefers-color-scheme: dark)") : null;
  const read = (): ThemeMode => {
    try {
      return parseThemeMode(w.localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (value: ThemeMode) => {
    try {
      w.localStorage.setItem(key, value);
    } catch {}
  };
  let mode: ThemeMode = read();
  const resolved = (): ResolvedTheme =>
    mode !== "system" ? mode : media ? (media.matches ? "dark" : "light") : fallback === "light" ? "light" : "dark";
  const swap = (target: Document, selector: string, attr: string, dark: boolean) => {
    for (const item of target.querySelectorAll(selector)) {
      const value = item.getAttribute(dark ? "data-dark" : "data-light");
      if (value && item.getAttribute(attr) !== value) item.setAttribute(attr, value);
    }
  };
  const swapHead = (target: Document, dark: boolean) => {
    swap(target, "link[data-theme-favicon]", "href", dark);
    swap(target, "meta[data-theme-color]", "content", dark);
  };
  const paint = (target: Document) => {
    const root = target.documentElement;
    const current = resolved();
    const dark = current === "dark";
    const pressed = dark ? "true" : "false";
    if (root.classList.contains("dark") !== dark) root.classList.toggle("dark", dark);
    if (root.style.colorScheme !== current) root.style.colorScheme = current;
    if (root.getAttribute("data-theme-mode") !== mode) root.setAttribute("data-theme-mode", mode);
    swapHead(target, dark);
    for (const toggle of target.querySelectorAll("[data-theme-toggle]")) {
      if (toggle.getAttribute("aria-pressed") !== pressed) toggle.setAttribute("aria-pressed", pressed);
    }
  };
  const apply = () => {
    paint(doc);
    doc.dispatchEvent(new CustomEvent<ThemeChangeDetail>(THEME_CHANGE, { detail: { mode, resolved: resolved() } }));
  };
  w.__brandTheme = { key, fallback, get: () => ({ mode, resolved: resolved() }) };
  doc.addEventListener(THEME_SET, (event) => {
    const next = parseThemeMode((event as CustomEvent<ThemeSetDetail>).detail?.mode);
    if (!next) return;
    mode = next;
    write(mode);
    apply();
  });
  doc.addEventListener("astro:before-swap", (event) => {
    const next = (event as Event & { newDocument?: Document }).newDocument;
    if (next) paint(next);
  });
  doc.addEventListener("astro:after-swap", apply);
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", () => paint(doc));
  media?.addEventListener?.("change", () => {
    if (mode === "system") apply();
  });
  w.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== key) return;
    const next = read();
    if (next === mode) return;
    mode = next;
    apply();
  });
  w.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    mode = read();
    apply();
  });
  apply();
}

const runtimeOf = (): ThemeRuntime | undefined =>
  typeof window === "undefined" ? undefined : (window as RuntimeWindow).__brandTheme;

function ensureRuntime(): void {
  if (typeof window !== "undefined" && !runtimeOf()) installRuntime(themeDefaults);
}

export function getTheme(): ThemeState {
  const runtime = runtimeOf();
  if (runtime) return runtime.get();
  if (typeof document === "undefined") return { mode: themeDefaults.fallback, resolved: "dark" };
  const root = document.documentElement;
  const resolved: ResolvedTheme = root.classList.contains("dark") ? "dark" : "light";
  return { mode: parseThemeMode(root.getAttribute("data-theme-mode")) ?? resolved, resolved };
}

export function setTheme(mode: ThemeMode): void {
  if (typeof document === "undefined" || !parseThemeMode(mode)) return;
  ensureRuntime();
  document.dispatchEvent(new CustomEvent<ThemeSetDetail>(THEME_SET, { detail: { mode } }));
}

export function toggleTheme(): ResolvedTheme {
  const next: ResolvedTheme = getTheme().resolved === "dark" ? "light" : "dark";
  setTheme(next);
  return next;
}

export function onThemeChange(callback: (state: ThemeState) => void): () => void {
  if (typeof document === "undefined") return () => {};
  ensureRuntime();
  const listener = (event: Event) => callback((event as CustomEvent<ThemeChangeDetail>).detail);
  document.addEventListener(THEME_CHANGE, listener);
  return () => document.removeEventListener(THEME_CHANGE, listener);
}

const THEME_TOGGLES_INSTALLED = "__brandThemeToggles";

function syncToggles(dark: boolean): void {
  for (const toggle of document.querySelectorAll<HTMLElement>("[data-theme-toggle]")) {
    toggle.setAttribute("aria-pressed", String(dark));
    const name = dark ? toggle.dataset.toLight : toggle.dataset.toDark;
    if (name !== undefined) toggle.setAttribute("aria-label", name);
  }
}

export function installThemeToggles(): void {
  if (typeof document === "undefined") return;
  const doc = document as Document & { [THEME_TOGGLES_INSTALLED]?: true };
  if (doc[THEME_TOGGLES_INSTALLED]) return;
  doc[THEME_TOGGLES_INSTALLED] = true;
  doc.addEventListener("click", (event) => {
    const toggle = (event.target instanceof Element ? event.target : null)?.closest<HTMLElement>("[data-theme-toggle]");
    if (!toggle) return;
    const dark = toggleTheme() === "dark";
    syncToggles(dark);
    toggle.dispatchEvent(new CustomEvent(BRAND_EVENTS.ThemeToggle.event, { bubbles: true, detail: { dark } }));
  });
  doc.addEventListener(THEME_CHANGE, (event) =>
    syncToggles((event as CustomEvent<ThemeChangeDetail>).detail.resolved === "dark"),
  );
  syncToggles(getTheme().resolved === "dark");
}
