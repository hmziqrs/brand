import { hmziqSiteMaterials } from "./hmziq-materials.ts";

const FAMILY_PRESET = /["']@hmziqrs\/brand-core\/presets\/hmziq["']/;

export function familyMaterialIn(code: string): string | undefined {
  if (!FAMILY_PRESET.test(code) || /\bmaterial\s*:/.test(code)) return undefined;
  const id = /\bid\s*:\s*["'`]([\w-]+)["'`]/.exec(code)?.[1];
  return (id ? hmziqSiteMaterials[id] : undefined) ?? undefined;
}
