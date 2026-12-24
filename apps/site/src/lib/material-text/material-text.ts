import { normalizeShaderRecipe, shaderLooks } from "@hmziqrs/brand-core/shaders/catalog";
import { startLiveShader } from "@hmziqrs/brand-core/shaders/mount";
import type { ShaderHandle, ShaderRenderOptions } from "@hmziqrs/brand-core/shaders/renderer";
import { logoColors, paint } from "@hmziqrs/brand-core/logo";

export type MaterialTextLook = {
  text: string;
  material: string;
  font: "sans" | "mono";
  align: "start" | "end" | "left" | "center" | "right";
  size: number;
  weight: number;
  tracking: number;
  lineHeight: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  amount: number;
  tint: string;
  tintAmount: number;
  stroke: number;
  speed: number;
  time: number;
  seed: number;
  animated: boolean;
};
export const materialTextMaterials = shaderLooks.map(({ id, name }) => ({ value: id, label: name }));
export const materialTextRanges = {
  size: { min: 16, max: 240, step: 1 },
  weight: { min: 300, max: 900, step: 100 },
  tracking: { min: -0.12, max: 0.12, step: 0.005 },
  lineHeight: { min: 0.8, max: 1.8, step: 0.01 },
  zoom: { min: 0.25, max: 3, step: 0.01 },
  offsetX: { min: 0, max: 100, step: 1 },
  offsetY: { min: 0, max: 100, step: 1 },
  amount: { min: 0, max: 1, step: 0.01 },
  tintAmount: { min: 0, max: 1, step: 0.01 },
  stroke: { min: 0, max: 2, step: 0.05 },
  speed: { min: 0.25, max: 2, step: 0.05 },
  time: { min: 0, max: 60, step: 0.1 },
  seed: { min: -1, max: 9999, step: 1 },
} as const;
export type MaterialTextNumber = keyof typeof materialTextRanges;
export const materialTextDefaults: MaterialTextLook = {
  text: "Make it\nmaterial.",
  material: "copper-sweep",
  font: "sans",
  align: "start",
  size: 112,
  weight: 800,
  tracking: -0.05,
  lineHeight: 0.96,
  zoom: 1,
  offsetX: 50,
  offsetY: 50,
  amount: 1,
  tint: "foreground",
  tintAmount: 0,
  stroke: 0,
  speed: 1,
  time: 0,
  seed: -1,
  animated: true,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

function asText(value: unknown): string | undefined {
  return typeof value === "string" ? value.slice(0, 512) : undefined;
}

function asMaterial(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return materialTextMaterials.some((item) => item.value === value) ? value : undefined;
}

function asFont(value: unknown): MaterialTextLook["font"] | undefined {
  return value === "sans" || value === "mono" ? value : undefined;
}

function asAlign(value: unknown): MaterialTextLook["align"] | undefined {
  return value === "start" || value === "end" || value === "left" || value === "center" || value === "right"
    ? value
    : undefined;
}

function isTint(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if ((logoColors as readonly string[]).includes(value)) return true;
  if (/^#(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/i.test(value)) return true;
  if (typeof CSS !== "undefined") return CSS.supports("color", value);
  return /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([a-z0-9.,%/ +-]*\)$/i.test(value);
}

function numberValue(key: MaterialTextNumber, value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const { min, max } = materialTextRanges[key];
  return Math.min(max, Math.max(min, value));
}

function assign<K extends keyof MaterialTextLook>(
  next: MaterialTextLook,
  key: K,
  value: MaterialTextLook[K] | undefined,
): boolean {
  if (value === undefined) return false;
  next[key] = value;
  return true;
}

function settingsSource(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error("Paste material text settings.");
  if (!("materialText" in value)) return value;
  if (!isRecord(value.materialText)) throw new Error("Paste material text settings.");
  return value.materialText;
}

export function normalizeMaterialText(value: unknown, base: MaterialTextLook = materialTextDefaults): MaterialTextLook {
  const source = settingsSource(value);
  const next = { ...base };
  let found = false;
  for (const key of Object.keys(materialTextRanges) as MaterialTextNumber[]) {
    if (assign(next, key, numberValue(key, source[key]))) found = true;
  }
  if (assign(next, "text", asText(source.text))) found = true;
  if (assign(next, "material", asMaterial(source.material))) found = true;
  if (assign(next, "font", asFont(source.font))) found = true;
  if (assign(next, "align", asAlign(source.align))) found = true;
  if (assign(next, "animated", typeof source.animated === "boolean" ? source.animated : undefined)) found = true;
  if (assign(next, "tint", isTint(source.tint) ? source.tint : undefined)) found = true;
  if (!found) throw new Error("No recognized material text settings. Copy from the Settings tab.");
  return next;
}

export function materialTextStyle(look: MaterialTextLook, src: string) {
  return [
    `--mt-image:url(${JSON.stringify(src)})`,
    `--mt-font:var(--font-${look.font})`,
    `--mt-size:${look.size}px`,
    `--mt-weight:${look.weight}`,
    `--mt-tracking:${look.tracking}em`,
    `--mt-line:${look.lineHeight}`,
    `--mt-align:${look.align}`,
    `--mt-zoom:${look.zoom * 100}%`,
    `--mt-x:${look.offsetX}%`,
    `--mt-y:${look.offsetY}%`,
    `--mt-solid:${(1 - look.amount) * 100}%`,
    `--mt-tint:${paint(look.tint)}`,
    `--mt-tint-amount:${look.tintAmount * 100}%`,
    `--mt-stroke:${look.stroke}px`,
    `--mt-amount:${look.amount}`,
  ].join(";");
}

export function materialTextRecipe(look: MaterialTextLook) {
  const preset = shaderLooks.find((item) => item.id === look.material) ?? shaderLooks[0];
  if (!preset) throw new Error("shaderLooks catalog is empty");
  return normalizeShaderRecipe({
    ...preset,
    zoom: preset.zoom * look.zoom,
    offsetX: (look.offsetX - 50) * 2,
    offsetY: (look.offsetY - 50) * 2,
    speed: look.speed,
    time: look.time,
    a: { ...preset.a, ...(look.seed >= 0 ? { seed: look.seed } : {}) },
    b: { ...preset.b, ...(look.seed >= 0 ? { seed: look.seed + 1 } : {}) },
  });
}

function paintLetters(context: CanvasRenderingContext2D, node: Text, text: string, bounds: DOMRect, descent: number) {
  const range = document.createRange();
  for (let i = 0; i < text.length;) {
    const point = text.codePointAt(i);
    if (point === undefined) break;
    const ch = String.fromCodePoint(point);
    range.setStart(node, i);
    range.setEnd(node, i + ch.length);
    const rect = range.getBoundingClientRect();
    i += ch.length;
    if (ch !== "\n") context.fillText(ch, rect.left - bounds.left, rect.bottom - bounds.top - descent);
  }
}

function parseLook(raw: string | undefined, fallback: MaterialTextLook): MaterialTextLook {
  if (!raw) return fallback;
  try {
    return normalizeMaterialText(JSON.parse(raw), fallback);
  } catch {
    return fallback;
  }
}

const MASK_KEYS = ["text", "font", "size", "weight", "tracking", "lineHeight", "align"] as const;

function renderMask(
  root: HTMLElement,
  label: HTMLElement,
  surface: HTMLElement,
  mask: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
) {
  const bounds = surface.getBoundingClientRect();
  const node = label.firstChild;
  if (!bounds.width || !bounds.height || !(node instanceof Text)) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  mask.width = Math.ceil(bounds.width * ratio);
  mask.height = Math.ceil(bounds.height * ratio);
  context.scale(ratio, ratio);
  const style = getComputedStyle(label);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = "alphabetic";
  const descent = context.measureText("Hg").fontBoundingBoxDescent;
  paintLetters(context, node, node.data, bounds, descent);
  surface.style.maskImage = `url(${mask.toDataURL()})`;
  root.dataset.mask = "ready";
}

function reportStatus(root: HTMLElement, status: string, message: string, cause?: string) {
  root.dataset.status = status;
  if (cause) root.dataset.cause = cause;
  else delete root.dataset.cause;
  root.dispatchEvent(new CustomEvent("material-text:status", { detail: { status, message, cause } }));
}

function startMaterialShader(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  options: () => ShaderRenderOptions,
  signal: AbortSignal,
  onHandle: (handle: ShaderHandle | undefined) => void,
) {
  startLiveShader({
    canvas,
    signal,
    options,
    onLoading: (slow, cause) => {
      onHandle(undefined);
      const wait = slow ? " This is taking longer than usual." : "";
      reportStatus(root, "loading", `Starting the live material renderer.${wait}`, cause);
    },
    onReady: (handle) => {
      onHandle(handle);
      handle.update(options());
      reportStatus(root, "ready", "Live shader material.");
    },
    onFailure: (cause) => {
      onHandle(undefined);
      reportStatus(root, "fallback", "Live renderer unavailable. Showing one continuous poster.", cause);
    },
    onTime: (time) => {
      root.dataset.time = String(time);
      root.dispatchEvent(new CustomEvent("material-text:time", { detail: time }));
    },
  });
}

export function mountMaterialText(root: HTMLElement) {
  const label = root.querySelector<HTMLElement>(".material-text-label");
  const surface = root.querySelector<HTMLElement>(".material-text-surface");
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const mask = document.createElement("canvas");
  const context = mask.getContext("2d");
  if (!label || !surface || !canvas || !context) return () => {};
  const controller = new AbortController();
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let handle: ShaderHandle | undefined;
  let started = false;
  let visible = false;
  let look = parseLook(root.dataset.look, materialTextDefaults);
  let maskFrame = 0;
  let disposed = false;
  const options = (): ShaderRenderOptions => ({
    recipe: materialTextRecipe(look),
    animated: look.animated && root.dataset.paused !== "true",
    quality: 1,
    output: 0,
    compare: -1,
  });
  const drawMask = () => {
    maskFrame = 0;
    if (!controller.signal.aborted) renderMask(root, label, surface, mask, context);
  };
  const queueMask = () => {
    if (controller.signal.aborted) return;
    cancelAnimationFrame(maskFrame);
    maskFrame = requestAnimationFrame(drawMask);
  };
  const start = () => {
    if (started || controller.signal.aborted) return;
    started = true;
    startMaterialShader(root, canvas, options, controller.signal, (next) => {
      handle = next;
    });
  };
  const update = () => {
    root.dataset.active = String(
      visible && !document.hidden && !media.matches && root.dataset.paused !== "true" && look.animated,
    );
    handle?.update(options());
    if (visible) start();
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry) return;
    if (!root.isConnected) {
      dispose();
      return;
    }
    visible = entry.isIntersecting;
    update();
  });
  const resize = new ResizeObserver(queueMask);
  const direction = new MutationObserver(() => (root.isConnected ? queueMask() : dispose()));
  const mutations = new MutationObserver((records) => {
    if (records.some((record) => record.attributeName === "data-look")) {
      const next = parseLook(root.dataset.look, look);
      if (MASK_KEYS.some((key) => next[key] !== look[key])) queueMask();
      look = next;
    }
    update();
  });
  observer.observe(root);
  resize.observe(label);
  mutations.observe(root, { attributes: true, attributeFilter: ["data-paused", "data-look"] });
  direction.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"], subtree: true });
  document.addEventListener("visibilitychange", update);
  media.addEventListener("change", update);
  document.fonts.addEventListener("loadingdone", queueMask);
  void document.fonts.ready.then(queueMask);
  queueMask();
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    controller.abort();
    handle?.dispose();
    cancelAnimationFrame(maskFrame);
    observer.disconnect();
    resize.disconnect();
    mutations.disconnect();
    direction.disconnect();
    document.removeEventListener("visibilitychange", update);
    media.removeEventListener("change", update);
    document.fonts.removeEventListener("loadingdone", queueMask);
  };
  return dispose;
}
