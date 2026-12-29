export const initiativeMaterials = {
  freeoxide: "copper-sweep",
  supernsh: "brushed-alloy",
  rustslop: "oxide-bloom",
  oxlabs: "carbon-twill",
} as const;

export const hmziqSiteMaterials: Readonly<Record<string, string | null>> = {
  hmziq: null,
  blog: null,
  labs: null,
  freeoxide: initiativeMaterials.freeoxide,
  "gpui-starter": initiativeMaterials.freeoxide,
  "gpui-query": initiativeMaterials.freeoxide,
  "gpui-form": initiativeMaterials.freeoxide,
  "claude-multi": null,
  supernsh: initiativeMaterials.supernsh,
  supermotion: initiativeMaterials.supernsh,
  scode: initiativeMaterials.supernsh,
  oxlabs: initiativeMaterials.oxlabs,
};

export const hmziqSymbolMaterials: Readonly<Record<string, string | null>> = {
  Hq: null,
  Bl: null,
  Lb: null,
  Fx: initiativeMaterials.freeoxide,
  Gs: initiativeMaterials.freeoxide,
  Gq: initiativeMaterials.freeoxide,
  Gf: initiativeMaterials.freeoxide,
  Cm: null,
  Sn: initiativeMaterials.supernsh,
  Sm: initiativeMaterials.supernsh,
  Sc: initiativeMaterials.supernsh,
  Ox: initiativeMaterials.oxlabs,
  Rs: initiativeMaterials.rustslop,
};
