import { hmziqSites } from "./hmziq.ts";

const FAMILY_PRESET = /["']@hmziqrs\/brand-core\/presets\/hmziq["']/;

export function familyMaterialIn(code: string): string | undefined {
  if (!FAMILY_PRESET.test(code) || /\bmaterial\s*:/.test(code)) return undefined;
  const id = /\bid\s*:\s*["'`]([\w-]+)["'`]/.exec(code)?.[1];
  return hmziqSites.find((site) => site.id === id)?.material ?? undefined;
}
