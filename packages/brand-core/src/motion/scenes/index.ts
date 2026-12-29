import type { SceneBuilder, SceneHandle, SceneOptions } from "./stage.ts";

export const sceneLoaders = {
  lattice: () => import("./lattice.ts").then((m) => m.lattice),
  network: () => import("./network.ts").then((m) => m.network),
  layers: () => import("./layers.ts").then((m) => m.layers),
  helix: () => import("./helix.ts").then((m) => m.helix),
  tiles: () => import("./tiles.ts").then((m) => m.tiles),
  thread: () => import("./thread.ts").then((m) => m.thread),
  blocks: () => import("./blocks.ts").then((m) => m.blocks),
  coins: () => import("./coins.ts").then((m) => m.coins),
  emblem: () => import("./emblem.ts").then((m) => m.emblem),
} as const satisfies Record<string, () => Promise<SceneBuilder>>;

export type SceneKind = keyof typeof sceneLoaders;

export async function mountScene(
  host: HTMLElement,
  kind: SceneKind,
  options?: SceneOptions,
): Promise<SceneHandle | null> {
  const [build, { mountStage }] = await Promise.all([sceneLoaders[kind](), import("./stage.ts")]);
  return mountStage(host, build, options);
}

export type { SceneHandle, SceneOptions };
