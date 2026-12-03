import { heroPicture, motionPeriod } from "@hmziq/brand-core/motion/frame"
import { motionDefaults, ringPresets, type RingMotion, type RingPreset } from "@hmziq/brand-core/motion/rings"

// Motion loops (assets.md phase 8): clocks are fitted to each period so the loop lands on its first frame, with movement running up to the cut.
// Presets keep their character (which rings move, and how); only the clocks shorten.

export const loopSeed = "hmziq"

/** A ripple's wave must end exactly on the cut: still lit breaks the seam, and a short wave leaves the tail resting on frame 0. */
const fitted: Record<Exclude<RingPreset, "still">, RingMotion> = {
  "ripple-turn": { orange: { kind: "turn", seconds: 10 }, gray: { kind: "ripple", every: 10 } },
  turn: { orange: { kind: "turn", seconds: 8 } },
  breathe: { orange: { kind: "breathe", seconds: 3 } },
  orbit: { orange: { kind: "orbit", seconds: 5 } },
  pair: { orange: { kind: "turn", seconds: 5 }, gray: { kind: "turn", seconds: 10 } },
  dial: { gray: { kind: "dial", rings: 4, seconds: 1.25 } },
  ripple: { gray: { kind: "ripple", every: motionDefaults.gray.ripple.cross + motionDefaults.gray.ripple.glow } },
}

export type Loop = { preset: Exclude<RingPreset, "still">; motion: RingMotion; /** Seconds; a whole number of frames at 30 fps. */ period: number }

/** Every moving preset, in ringPresets' order. */
export const loops: Loop[] = (Object.keys(ringPresets) as RingPreset[])
  .filter((preset): preset is Exclude<RingPreset, "still"> => preset !== "still")
  .map((preset) => {
    const motion = fitted[preset]
    const period = motionPeriod(heroPicture(loopSeed).list, motion, loopSeed)
    if (period === null) throw new Error(`The ${preset} loop doesn't move`)
    return { preset, motion, period }
  })
