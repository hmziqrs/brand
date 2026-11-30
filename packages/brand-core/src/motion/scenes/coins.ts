import { CylinderGeometry, DoubleSide, Group, Mesh, ShapeGeometry, type BufferGeometry, type MeshBasicMaterial } from "three"
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js"
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js"
import { FAINT, flat, line, type SceneBuilder } from "./stage"

/*
 * Coins for a donate or pricing section: the picked coin large and solid
 * oxide with its logo cut out and a reeded edge, the others small line
 * coins on a tilted orbit around it. Made to sit beside the donate card.
 *
 * Settings: `icons`, logo paths in a 24×24 box (Simple Icons paths work),
 * and `pick`, the index of the large one.
 */

const SEGMENTS = 72
const loader = new SVGLoader()

function logo(d: string, size: number, z: number, back: boolean, material: MeshBasicMaterial) {
  const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${d}"/></svg>`)
  const geometry = new ShapeGeometry(data.paths.flatMap((p) => SVGLoader.createShapes(p)), 6)
  geometry.translate(-12, -12, 0)
  geometry.scale(size / 24, -size / 24, 1)
  const mesh = new Mesh(geometry, material)
  mesh.position.z = z
  if (back) mesh.rotation.y = Math.PI
  return mesh
}

function circles(radius: number, depths: number[]) {
  const out: number[] = []
  for (const z of depths) {
    for (let i = 0; i < SEGMENTS; i++) {
      const a = (i / SEGMENTS) * Math.PI * 2
      const b = ((i + 1) / SEGMENTS) * Math.PI * 2
      out.push(Math.cos(a) * radius, Math.sin(a) * radius, z, Math.cos(b) * radius, Math.sin(b) * radius, z)
    }
  }
  return out
}

function segments(positions: number[], material: ReturnType<typeof line>) {
  const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), material)
  lines.frustumCulled = false
  return lines
}

function coin(icon: string, radius: number, hero: boolean) {
  const group = new Group()
  const thick = radius * (hero ? 0.16 : 0.14)
  const half = thick / 2
  const body: BufferGeometry = new CylinderGeometry(radius, radius, thick, SEGMENTS, 1).rotateX(Math.PI / 2)
  const face = flat(hero ? "accent" : "paper")
  const side = flat(hero ? "accent" : "paper", hero ? 0.72 : 1)
  group.add(new Mesh(body, [side, face, face]))

  const glyph = flat(hero ? "paper" : "ink", hero ? 1 : 0.8)
  glyph.side = DoubleSide
  const size = radius * 1.05
  group.add(logo(icon, size, half + 0.002, false, glyph), logo(icon, size, -half - 0.002, true, glyph))

  const rim = radius * 1.003
  if (hero) {
    const ridges: number[] = []
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2
      ridges.push(Math.cos(a) * rim, Math.sin(a) * rim, -half, Math.cos(a) * rim, Math.sin(a) * rim, half)
    }
    group.add(segments(ridges, line("paper", 1)))
    group.add(segments(circles(radius * 0.86, [half + 0.003, -half - 0.003]), line("paper", 1)))
  } else {
    group.add(segments(circles(rim, [half, -half]), line("ink", 1.25, 0.55)))
    group.add(segments(circles(radius * 0.84, [half + 0.003, -half - 0.003]), line("ink", 1, FAINT)))
  }
  return group
}

export const coins: SceneBuilder = ({ scene, random, settings }) => {
  const icons = (settings?.icons as string[] | undefined)?.filter(Boolean) ?? []
  const list = icons.length ? icons : ["M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20zM12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z"]
  const pick = Math.min(Math.max(0, Number(settings?.pick ?? 0)), list.length - 1)

  const hero = coin(list[pick], 1.45, true)
  scene.add(hero)

  const orbit = new Group()
  orbit.rotation.set(0.38, 0, -0.22)
  scene.add(orbit)
  const others = list.filter((_, i) => i !== pick).slice(0, 9)
  const start = random() * Math.PI * 2
  const small = others.map((icon, i) => {
    const c = coin(icon, 0.4, false)
    orbit.add(c)
    return { c, a: start + (i / Math.max(1, others.length)) * Math.PI * 2, spin: random() * Math.PI }
  })

  const R = 2.95
  return {
    size: [7.6, 5],
    fov: 30,
    update(t) {
      hero.rotation.set(0.12 * Math.sin(t * 0.3), -0.5 + t * 0.45, 0.05)
      hero.position.y = 0.06 * Math.sin(t * 0.7)
      for (const { c, a, spin } of small) {
        const angle = a + t * 0.12
        c.position.set(Math.cos(angle) * R, 0, Math.sin(angle) * R)
        c.rotation.set(-0.38, spin + t * 0.5, 0.22)
      }
    },
  }
}
