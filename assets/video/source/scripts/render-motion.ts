// Renders motion loop exports (assets.md phase 8): every ring preset as a 1920×1080 WebM, plus the 640-wide ripple-turn GIF.
// Each loop is seam-checked before rendering: its period ends where it began, and its last frame differs from its first.
//
//   bun run render:motion                    every loop and the GIF
//   bun run render:motion --only ripple-turn one loop
import { mkdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import { color, readTheme } from "@hmziq/brand-core/color"
import { heroPicture, ringFrames } from "@hmziq/brand-core/motion/frame"
import { bundle } from "@remotion/bundler"
import { renderMedia, selectComposition } from "@remotion/renderer"

import { loopSeed, loops, type Loop } from "../src/loops.ts"
import { digest, fileEntry, flag, inputs, rendererVersions, root, writeManifest } from "./manifest.ts"
import { webpackOverride } from "./webpack.ts"

const entryPoint = join(root, "assets/video/source/src/index.ts")
const exportsDir = join(root, "assets/motion/exports")
const fps = 30

/** Seam check: the state at the period end must equal the start, and the frame before the wrap must not copy the first; otherwise the cut shows. */
function seam(loop: Loop) {
  const picture = heroPicture(loopSeed)
  const tokens = readTheme(readFileSync(join(root, "packages/brand-core/theme.css"), "utf8")).dark
  const palette = { primary: color(tokens, "primary"), line: color(tokens, "line"), foreground: color(tokens, "foreground") }
  const at = (t: number) => JSON.stringify(ringFrames(picture.list, loop.motion, loopSeed, palette, t))
  const frames = Math.round(loop.period * fps)
  return { wraps: at(0) === at(loop.period), live: at(0) !== at((frames - 1) / fps) }
}

const settings = { fps, width: 1920, height: 1080, codec: "vp9", gif: { id: "ripple-turn-640", width: 640, height: 360, fps: 15 }, loops: {} as Record<string, { period: number; frames: number }> }
for (const loop of loops) {
  const { wraps, live } = seam(loop)
  if (!wraps) throw new Error(`The ${loop.preset} loop does not land on its first frame at ${loop.period}s — fix its timers in src/loops.ts`)
  if (!live) throw new Error(`The ${loop.preset} loop rests on its first frame before the cut — its movement must run right up to the period (fit its timers in src/loops.ts)`)
  settings.loops[loop.preset] = { period: loop.period, frames: Math.round(loop.period * fps) }
}

const serveUrl = await bundle({ entryPoint, webpackOverride, onProgress: () => {} })
const files = []
mkdirSync(exportsDir, { recursive: true })

const wanted = flag("only") ? [flag("only")] : loops.map((loop) => loop.preset)
for (const preset of wanted) {
  const loop = loops.find((l) => l.preset === preset)
  if (!loop) throw new Error(`No loop ${preset}. Known: ${loops.map((l) => l.preset).join(", ")}`)
  const composition = await selectComposition({ serveUrl, id: `${preset}-loop` })
  if (composition.durationInFrames !== Math.round(loop.period * fps)) {
    throw new Error(`${preset}-loop is ${composition.durationInFrames} frames, not the ${Math.round(loop.period * fps)} of one period`)
  }
  const out = join(exportsDir, `${preset}.webm`)
  await renderMedia({ composition, serveUrl, codec: "vp9", outputLocation: out })
  const bytes = readFileSync(out)
  files.push(fileEntry(`${preset}.webm`, bytes, { width: composition.width, height: composition.height, duration: composition.durationInFrames / composition.fps, fps: composition.fps, codec: "vp9 / WebM" }))
  console.log(`rendered ${preset}.webm (${bytes.length} bytes, ${(composition.durationInFrames / composition.fps).toFixed(2)}s)`)
}

if (!flag("only")) {
  const gif = await selectComposition({ serveUrl, id: "ripple-turn-640" })
  const out = join(exportsDir, "ripple-turn-640.gif")
  await renderMedia({ composition: gif, serveUrl, codec: "gif", outputLocation: out })
  const bytes = readFileSync(out)
  files.push(fileEntry("ripple-turn-640.gif", bytes, { width: gif.width, height: gif.height, duration: gif.durationInFrames / gif.fps, fps: gif.fps, codec: "gif" }))
  console.log(`rendered ripple-turn-640.gif (${bytes.length} bytes)`)

  const inputList = inputs()
  writeManifest(exportsDir, {
    target: "motion",
    command: "bun run render:motion",
    digest: digest(inputList, settings),
    renderers: rendererVersions,
    settings,
    inputs: inputList,
    files,
  })
  console.log(`wrote ${join(exportsDir, "manifest.json")}`)
}
