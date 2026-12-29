import * as THREE from "three";
import * as THREE_Line2 from "three/examples/jsm/lines/Line2.js";
import * as THREE_LineGeometry from "three/examples/jsm/lines/LineGeometry.js";
import * as THREE_LineSegments2 from "three/examples/jsm/lines/LineSegments2.js";
import * as THREE_LineSegmentsGeometry from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { FAINT, line, movePoints, moveSegments, type SceneBuilder } from "./stage.ts";

const POINTS = 420;
const LENGTH = 44;
const RADIUS = 0.95;
const TURNS = 6;
const RUNG_EVERY = 5;

export const helix: SceneBuilder = ({ scene, random }) => {
  const ribbon = new THREE.Group();
  scene.add(ribbon);
  const offset = 1.1 + random() * 0.4;

  const edges = [0, offset].map((shift, i) => {
    const points = new Float32Array(POINTS * 3);
    const geometry = new THREE_LineGeometry.LineGeometry();
    geometry.setPositions(points);
    const edge = new THREE_Line2.Line2(geometry, i === 0 ? line("accent", 2) : line("ink", 1.25, 0.5));
    edge.frustumCulled = false;
    ribbon.add(edge);
    return { shift, points, geometry };
  });

  const rungCount = Math.floor(POINTS / RUNG_EVERY);
  const rungPositions = new Float32Array(rungCount * 6);
  const rungGeometry = new THREE_LineSegmentsGeometry.LineSegmentsGeometry().setPositions(rungPositions);
  const rungs = new THREE_LineSegments2.LineSegments2(rungGeometry, line("ink", 1, FAINT));
  rungs.frustumCulled = false;
  ribbon.add(rungs);

  const start = random() * Math.PI * 2;
  return {
    size: [9, 3.4],
    fov: 14,
    update(t) {
      const phase = start + t * 0.45;
      const inv = 1 / (POINTS - 1);
      const turnScale = Math.PI * 2 * TURNS;
      for (const e of edges) {
        const pts = e.points;
        const shift = phase + e.shift;
        for (let i = 0; i < POINTS; i++) {
          const u = i * inv;
          const a = u * turnScale + shift;
          const o = i * 3;
          pts[o] = (u - 0.5) * LENGTH;
          pts[o + 1] = Math.sin(a) * RADIUS;
          pts[o + 2] = Math.cos(a) * RADIUS;
        }
        movePoints(e.geometry, pts);
      }
      const [edgeA, edgeB] = edges;
      if (edgeA && edgeB) {
        const ptsA = edgeA.points;
        const ptsB = edgeB.points;
        for (let r = 0; r < rungCount; r++) {
          const i = r * RUNG_EVERY * 3;
          const o = r * 6;
          rungPositions[o] = ptsA[i] ?? 0;
          rungPositions[o + 1] = ptsA[i + 1] ?? 0;
          rungPositions[o + 2] = ptsA[i + 2] ?? 0;
          rungPositions[o + 3] = ptsB[i] ?? 0;
          rungPositions[o + 4] = ptsB[i + 1] ?? 0;
          rungPositions[o + 5] = ptsB[i + 2] ?? 0;
        }
      }
      moveSegments(rungGeometry, rungPositions);
      ribbon.rotation.set(0.1 * Math.sin(t * 0.06), 0.18 * Math.sin(t * 0.05), 0);
    },
  };
};
