// Coordinates are percentages of the whole district. At the default camera the
// visible square in this coordinate system spans roughly 30..70 on both axes.
export type Point = [number, number];
export type Material =
  | 'path'
  | 'road'
  | 'wood'
  | 'water'
  | 'track'
  | 'glass'
  | 'stone'
  | 'grass'
  | 'sand'
  | 'clay';
export type Strip = {
  material: Material;
  wide: number;
  points: Point[];
  bounds: [number, number, number, number];
  closed: boolean;
  filled: boolean;
};
export function strip(material: Material, wide: number, points: Point[], closed = false, filled = false): Strip {
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1]),
    pad = wide / 2;
  return {
    material,
    wide,
    points,
    closed,
    filled,
    bounds: [Math.min(...x) - pad, Math.max(...x) + pad, Math.min(...y) - pad, Math.max(...y) + pad],
  };
}
export const lane = (width: number, ...points: Point[]) => strip('path', width, points);
export const slab = (material: Material, ...points: Point[]) => strip(material, 0, points, true, true);
export const dock = (width: number, ...points: Point[]) => strip('wood', width, points);
export function oval(material: Material, cx: number, cy: number, rx: number, ry: number, wide = 0, steps = 48) {
  return strip(
    material,
    wide,
    Array.from({ length: steps }, (_, i): Point => {
      const a = (2 * Math.PI * i) / steps;
      return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    }),
    true,
    !wide,
  );
}
// Sample the same spline for the Skia painter and the navigation grid.
export function bend(material: Material, width: number, ...p: Point[]) {
  const points: Point[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i]!,
      b = p[i]!,
      c = p[i + 1]!,
      d = p[i + 2] ?? c;
    for (let j = 0; j < 9; j++) {
      const t = j / 9;
      const axis = (k: 0 | 1) =>
        b[k] +
        0.5 *
          t *
          (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])));
      points.push([axis(0), axis(1)]);
    }
  }
  points.push(p[p.length - 1]!);
  return strip(material, width, points);
}
export const trail = (w: number, ...p: Point[]) => bend('path', w, ...p);
export const road = (w: number, ...p: Point[]) => strip('road', w, p);
export const glass = (w: number, ...p: Point[]) => strip('glass', w, p);
