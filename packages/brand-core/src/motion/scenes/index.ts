import { blocks } from "./blocks"
import { coins } from "./coins"
import { emblem } from "./emblem"
import { helix } from "./helix"
import { lattice } from "./lattice"
import { layers } from "./layers"
import { network } from "./network"
import { mountStage, type SceneHandle, type SceneOptions } from "./stage"
import { thread } from "./thread"
import { tiles } from "./tiles"

export const scenes = { lattice, network, layers, helix, tiles, thread, blocks, coins, emblem }
export type SceneKind = keyof typeof scenes

export function mountScene(host: HTMLElement, kind: SceneKind, options?: SceneOptions): SceneHandle | null {
  return mountStage(host, scenes[kind], options)
}

export type { SceneHandle, SceneOptions }
