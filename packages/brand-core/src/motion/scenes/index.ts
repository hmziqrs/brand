/* Load lazily (import()) so pages without a scene never download three.js. */
import { coins } from "./coins"
import { helix } from "./helix"
import { lattice } from "./lattice"
import { layers } from "./layers"
import { network } from "./network"
import { mountStage, type SceneHandle, type SceneOptions } from "./stage"
import { thread } from "./thread"
import { tiles } from "./tiles"

export const scenes = { lattice, network, layers, helix, tiles, thread, coins }
export type SceneKind = keyof typeof scenes

/** Fills `host` with a scene. Returns null when WebGL isn't there; show the fallback then. */
export function mountScene(host: HTMLElement, kind: SceneKind, options?: SceneOptions): SceneHandle | null {
  return mountStage(host, scenes[kind], options)
}

export type { SceneHandle, SceneOptions }
