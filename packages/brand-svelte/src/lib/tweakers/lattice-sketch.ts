import { latticeModel, type LatticeSettings } from "@hmziqrs/brand-core/motion/scenes/lattice";

type Point = { x: number; y: number; z: number };

const TURN = 0.42;
const LEAN = 0.34;

function project({ x, y, z }: Point) {
  const across = x * Math.cos(TURN) + z * Math.sin(TURN);
  const away = z * Math.cos(TURN) - x * Math.sin(TURN);
  return {
    at: `${across.toFixed(2)} ${(away * Math.sin(LEAN) - y * Math.cos(LEAN)).toFixed(2)}`,
    near: y * Math.sin(LEAN) + away * Math.cos(LEAN) > 0,
  };
}

function dots(points: readonly Point[]) {
  const spots = points.map(project);
  const path = (near: boolean) =>
    spots
      .filter((spot) => spot.near === near)
      .map((spot) => `M${spot.at}h0`)
      .join("");
  return { near: path(true), far: path(false) };
}

export function latticeSketch(settings: Partial<LatticeSettings> = {}) {
  const { iron, oxygen, bonds, scale } = latticeModel(settings);
  const lines: string[] = [];
  for (let i = 0; i + 5 < bonds.length; i += 6) {
    const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0] = bonds.slice(i, i + 6);
    lines.push(`M${project({ x: ax, y: ay, z: az }).at}L${project({ x: bx, y: by, z: bz }).at}`);
  }
  const reach = scale * 0.9;
  return {
    viewBox: `${-reach} ${-reach} ${reach * 2} ${reach * 2}`,
    iron: dots(iron),
    oxygen: dots(oxygen),
    bonds: lines.join(""),
  };
}
