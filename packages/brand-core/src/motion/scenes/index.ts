import { mountStage, type SceneBuilder, type SceneHandle, type SceneOptions } from "./stage"

export const sceneLoaders = {
  lattice: () => import("./lattice").then((m) => m.lattice),
  network: () => import("./network").then((m) => m.network),
  layers: () => import("./layers").then((m) => m.layers),
  helix: () => import("./helix").then((m) => m.helix),
  tiles: () => import("./tiles").then((m) => m.tiles),
  thread: () => import("./thread").then((m) => m.thread),
  blocks: () => import("./blocks").then((m) => m.blocks),
  coins: () => import("./coins").then((m) => m.coins),
  emblem: () => import("./emblem").then((m) => m.emblem),
} as const satisfies Record<string, () => Promise<SceneBuilder>>

export type SceneKind = keyof typeof sceneLoaders

export async function mountScene(host: HTMLElement, kind: SceneKind, options?: SceneOptions): Promise<SceneHandle | null> {
  const build = await sceneLoaders[kind]()
  return mountStage(host, build, options)
}

export type { SceneHandle, SceneOptions }
