import * as THREE from "three";
import * as THREE_LineSegments2 from "three/examples/jsm/lines/LineSegments2.js";
import * as THREE_LineSegmentsGeometry from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { FAINT, flat, line, moveSegments, type SceneBuilder } from "./stage.ts";

const ROWS = 7;
const COLS = 72;
const STEP = 0.55;
const SIDE = STEP * 0.72;

export const tiles: SceneBuilder = ({ scene, random }) => {
  const field = new THREE.Group();
  field.rotation.set(-0.55, 0, 0.06);
  scene.add(field);

  const pick = { row: 2 + Math.floor(random() * (ROWS - 4)), col: Math.floor(COLS / 2) - 4 + Math.floor(random() * 8) };
  const cells = Array.from({ length: ROWS * COLS }, (_, i) => ({ row: Math.floor(i / COLS), col: i % COLS })).filter(
    (c) => c.row !== pick.row || c.col !== pick.col,
  );
  const at = (c: { row: number; col: number }) =>
    [(c.col - (COLS - 1) / 2) * STEP, (c.row - (ROWS - 1) / 2) * STEP] as const;
  const wave = (t: number, c: { row: number; col: number }) => 0.22 * Math.sin(t * 0.55 + c.col * 0.38 + c.row * 0.3);

  const positions = new Float32Array(cells.length * 24);
  const outlines = new THREE_LineSegmentsGeometry.LineSegmentsGeometry().setPositions(positions);
  const lines = new THREE_LineSegments2.LineSegments2(outlines, line("ink", 1, FAINT));
  lines.frustumCulled = false;
  const square = new THREE.Mesh(new THREE.PlaneGeometry(SIDE, SIDE), flat("accent"));
  square.position.set(...at(pick), 0);
  field.add(lines, square);

  const coords = cells.map((c) => {
    const [x, y] = at(c);
    return { x, y, phase: c.col * 0.38 + c.row * 0.3 };
  });
  const h = SIDE / 2;
  return {
    size: [9, 3.4],
    fov: 14,
    update(t) {
      const baseT = t * 0.55;
      for (let i = 0; i < coords.length; i++) {
        const c = coords[i];
        if (!c) continue;
        const x = c.x;
        const y = c.y;
        const z = 0.22 * Math.sin(baseT + c.phase);
        const x0 = x - h;
        const x1 = x + h;
        const y0 = y - h;
        const y1 = y + h;
        const o = i * 24;
        positions[o] = x0;
        positions[o + 1] = y0;
        positions[o + 2] = z;
        positions[o + 3] = x1;
        positions[o + 4] = y0;
        positions[o + 5] = z;
        positions[o + 6] = x1;
        positions[o + 7] = y0;
        positions[o + 8] = z;
        positions[o + 9] = x1;
        positions[o + 10] = y1;
        positions[o + 11] = z;
        positions[o + 12] = x1;
        positions[o + 13] = y1;
        positions[o + 14] = z;
        positions[o + 15] = x0;
        positions[o + 16] = y1;
        positions[o + 17] = z;
        positions[o + 18] = x0;
        positions[o + 19] = y1;
        positions[o + 20] = z;
        positions[o + 21] = x0;
        positions[o + 22] = y0;
        positions[o + 23] = z;
      }
      moveSegments(outlines, positions);
      square.position.z = wave(t, pick);
      field.rotation.y = 0.12 * Math.sin(t * 0.05);
    },
  };
};
