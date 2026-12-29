import presets from "./presets.json";

export type ShaderLayer = {
  mode: number;
  scale: number;
  warp: number;
  detail: number;
  angle: number;
  seed: number;
  density: number;
  speed: number;
  contrast: number;
  balance: number;
  grain: number;
};

export type ShaderWeave = {
  flat: number;
  over: number;
  under: number;
  sheenWidth: number;
  bundle: number;
  filaments: number;
  filamentStrength: number;
  resin: number;
};

export type ShaderRecipe = {
  id: string;
  name: string;
  a: ShaderLayer;
  b: ShaderLayer;
  mix: number;
  blend: number;
  palette: string[];
  exposure: number;
  saturation: number;
  relief: number;
  lightAngle: number;
  roughness: number;
  vignette: number;
  grain: number;
  lightIntensity: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  speed: number;
  time: number;
  weave?: ShaderWeave;
};

export const shaderLooks: ShaderRecipe[] = presets.looks;
export const shaderAlgorithms = presets.algorithms;
export const shaderPalettes: Record<string, string[]> = presets.palettes;

const layerRanges: Record<keyof ShaderLayer, [number, number]> = {
  mode: [0, 29],
  scale: [0.25, 4],
  warp: [0, 2],
  detail: [2, 6],
  angle: [-Math.PI, Math.PI],
  seed: [0, 9999],
  density: [0.2, 3],
  speed: [0, 2],
  contrast: [0.5, 2.5],
  balance: [-0.4, 0.4],
  grain: [0, 1],
};
const recipeRanges: Record<string, [number, number]> = {
  mix: [0, 1],
  blend: [0, 5],
  exposure: [-1, 1],
  saturation: [0, 1.6],
  relief: [0, 2.5],
  lightAngle: [-Math.PI, Math.PI],
  roughness: [0, 1],
  vignette: [0, 1],
  grain: [0, 1],
  lightIntensity: [0, 1],
  zoom: [0.25, 4],
  offsetX: [-100, 100],
  offsetY: [-100, 100],
  speed: [0.25, 2],
  time: [0, 60],
};
export const weaveRanges: Record<keyof ShaderWeave, [number, number]> = {
  flat: [0, 1],
  over: [0, 1.5],
  under: [0, 1.5],
  sheenWidth: [-0.8, 2],
  bundle: [-0.3, 1],
  filaments: [-10, 10],
  filamentStrength: [-0.065, 0.2],
  resin: [-0.07, 0.2],
};
export const weaveDefaults: ShaderWeave = {
  flat: 0,
  over: 0,
  under: 0,
  sheenWidth: 0,
  bundle: 0,
  filaments: 0,
  filamentStrength: 0,
  resin: 0,
};

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Paste a shader recipe or settings object.");
  return value as Record<string, unknown>;
}

function mergeNumbers(target: object, patch: Record<string, unknown>, ranges: Record<string, [number, number]>) {
  for (const [key, [min, max]] of Object.entries(ranges)) {
    if (!(key in patch)) continue;
    const value = patch[key];
    if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`Invalid ${key} value.`);
    const clamped = Math.max(min, Math.min(max, value));
    (target as Record<string, number>)[key] = ["mode", "detail", "seed", "blend"].includes(key)
      ? Math.round(clamped)
      : clamped;
  }
}

export const MATERIAL_SCHEMA = "brand-material-v2";
export const MATERIAL_SCHEMAS: readonly string[] = [MATERIAL_SCHEMA];

function copyRecipe(recipe: ShaderRecipe): ShaderRecipe {
  const copy = { ...recipe, a: { ...recipe.a }, b: { ...recipe.b }, palette: [...recipe.palette] };
  if (recipe.weave) copy.weave = { ...recipe.weave };
  return copy;
}

function mergeLayers(next: ShaderRecipe, patch: Record<string, unknown>) {
  for (const side of ["a", "b"] as const) {
    if (side in patch) mergeNumbers(next[side], object(patch[side]), layerRanges);
  }
}

function mergeWeave(next: ShaderRecipe, patch: Record<string, unknown>) {
  if (!("weave" in patch)) return;
  const weave = { ...weaveDefaults, ...next.weave };
  mergeNumbers(weave, object(patch.weave), weaveRanges);
  next.weave = weave;
}

function validPalette(value: unknown): value is [string, string, string] {
  if (!Array.isArray(value) || value.length !== 3) return false;
  return value.every(
    (color) =>
      typeof color === "string" &&
      /^#[\da-f]{6}$/i.test(color) &&
      (typeof CSS === "undefined" || CSS.supports("color", color)),
  );
}

function mergePalette(next: ShaderRecipe, patch: Record<string, unknown>) {
  if (!("palette" in patch)) return;
  if (!validPalette(patch.palette)) throw new Error("The palette needs three six-digit hex colors.");
  next.palette = [...patch.palette];
}

function mergeIdentity(next: ShaderRecipe, patch: Record<string, unknown>) {
  for (const key of ["id", "name"] as const) {
    if (!(key in patch)) continue;
    if (typeof patch[key] !== "string") throw new Error(`Invalid ${key}.`);
    next[key] = patch[key].slice(0, 80);
  }
}

export function normalizeShaderRecipe(input: unknown, current?: ShaderRecipe): ShaderRecipe {
  const wrapper = object(input);
  if ("schema" in wrapper && !MATERIAL_SCHEMAS.includes(String(wrapper.schema)))
    throw new Error(`Choose a ${MATERIAL_SCHEMA} recipe.`);
  const patch = object(wrapper.recipe ?? wrapper);
  const known = [...Object.keys(recipeRanges), "a", "b", "palette", "id", "name", "weave"];
  if (!known.some((key) => key in patch)) throw new Error("No shader settings found.");
  const base = current ?? shaderLooks[0];
  if (!base) throw new Error("No default shader recipe found.");
  const next = copyRecipe(base);
  mergeNumbers(next, patch, recipeRanges);
  mergeLayers(next, patch);
  mergeWeave(next, patch);
  mergePalette(next, patch);
  mergeIdentity(next, patch);
  return next;
}

const kitTwill = shaderLooks.find((look) => look.id === "carbon-twill");
const carbon = (id: string, name: string, balance: number, weave: Partial<ShaderWeave>): ShaderRecipe[] =>
  kitTwill
    ? [
        {
          ...copyRecipe(kitTwill),
          id,
          name,
          vignette: 0,
          a: { ...kitTwill.a, balance },
          weave: { ...weaveDefaults, ...weave },
        },
      ]
    : [];

export const carbonLooks: ShaderRecipe[] = [
  ...(kitTwill ? [copyRecipe(kitTwill)] : []),
  ...carbon("carbon-flat-dark", "Flat carbon, dark", -0.05, { flat: 1, over: 0.32, under: 0.02 }),
  ...carbon("carbon-flat-mid", "Flat carbon, mid", 0.05, { flat: 1, over: 0.62, under: 0.24 }),
  ...carbon("carbon-flat-light", "Flat carbon, light", 0.22, { flat: 1, over: 1, under: 0.55 }),
];

const HEX_RGB_CACHE = new Map<string, readonly [number, number, number]>();

function parseHexRgb(hex: string | undefined): readonly [number, number, number] {
  if (hex === undefined) return [0, 0, 0];
  let rgb = HEX_RGB_CACHE.get(hex);
  if (!rgb) {
    rgb = [
      parseInt(hex.slice(1, 3), 16) / 255,
      parseInt(hex.slice(3, 5), 16) / 255,
      parseInt(hex.slice(5, 7), 16) / 255,
    ];
    if (HEX_RGB_CACHE.size >= 256) HEX_RGB_CACHE.clear();
    HEX_RGB_CACHE.set(hex, rgb);
  }
  return rgb;
}

function writeLayerUniforms(out: Float32Array, offset: number, l: ShaderLayer): void {
  out[offset] = l.mode;
  out[offset + 1] = l.scale;
  out[offset + 2] = l.warp;
  out[offset + 3] = l.detail;
  out[offset + 4] = l.angle;
  out[offset + 5] = l.seed;
  out[offset + 6] = l.density;
  out[offset + 7] = l.speed;
  out[offset + 8] = l.contrast;
  out[offset + 9] = l.balance;
  out[offset + 10] = l.grain;
  out[offset + 11] = 0;
}

function writeWeaveUniforms(out: Float32Array, weave: ShaderWeave | undefined): void {
  const w = weave ?? weaveDefaults;
  out[56] = w.flat;
  out[57] = w.over;
  out[58] = w.under;
  out[59] = w.sheenWidth;
  out[60] = w.bundle;
  out[61] = w.filaments;
  out[62] = w.filamentStrength;
  out[63] = w.resin;
}

export type ShaderUniformTarget = { width: number; height: number; output?: number; compare?: number };

export function writeShaderUniforms(
  out: Float32Array,
  recipe: ShaderRecipe,
  target: ShaderUniformTarget,
): Float32Array {
  const c0 = parseHexRgb(recipe.palette[0]);
  const c1 = parseHexRgb(recipe.palette[1]);
  const c2 = parseHexRgb(recipe.palette[2]);
  out[0] = target.width;
  out[1] = target.height;
  out[2] = recipe.time;
  out[3] = target.output ?? 0;
  out[4] = recipe.mix;
  out[5] = recipe.blend;
  out[6] = recipe.exposure;
  out[7] = recipe.saturation;
  out[8] = recipe.relief;
  out[9] = recipe.lightAngle;
  out[10] = recipe.vignette;
  out[11] = recipe.roughness;
  out[12] = c0[0];
  out[13] = c0[1];
  out[14] = c0[2];
  out[15] = 1;
  out[16] = c1[0];
  out[17] = c1[1];
  out[18] = c1[2];
  out[19] = 1;
  out[20] = c2[0];
  out[21] = c2[1];
  out[22] = c2[2];
  out[23] = 1;
  out[24] = recipe.offsetX;
  out[25] = recipe.offsetY;
  out[26] = recipe.zoom;
  out[27] = target.compare ?? -1;
  out[28] = recipe.grain;
  out[29] = recipe.lightIntensity;
  out[30] = 0;
  out[31] = 0;
  writeLayerUniforms(out, 32, recipe.a);
  writeLayerUniforms(out, 44, recipe.b);
  writeWeaveUniforms(out, recipe.weave);
  return out;
}

export function shaderUniforms(recipe: ShaderRecipe, width: number, height: number, output = 0, compare = -1) {
  return writeShaderUniforms(new Float32Array(64), recipe, { width, height, output, compare });
}

export function shaderRecipeDocument(recipe: ShaderRecipe, width = 2048, height = 1280, output = 0) {
  return {
    schema: MATERIAL_SCHEMA,
    name: recipe.name,
    recipe: copyRecipe(recipe),
    uniformFloats: Array.from(shaderUniforms(recipe, width, height, output)),
    uniformBytes: 256,
    outputSize: [width, height],
    shader: "materials.wgsl",
    outputMap: output,
    colorSpace: "sRGB-encoded output to a non-sRGB render target",
    tileable: false,
  };
}
