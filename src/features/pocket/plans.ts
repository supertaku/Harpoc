import { indoorScenes } from './indoor';
import { outdoor } from './maps';
import { slab, type Strip } from './strips';

export type { Material, Point, Strip } from './strips';

// The ground of every place, by its number in `templates`.
export const plans: Strip[][] = [];
for (const [index, place] of Object.entries(outdoor)) plans[Number(index)] = place!.ground;

// Indoor flooring spans the whole room, with the rugs marking additional gathering areas.
for (const [index, scene] of Object.entries(indoorScenes)) {
  if (!scene) continue;
  plans[Number(index)] = [
    slab('wood', [0, 19], [100, 19], [100, 90], [0, 90]),
    ...scene.rugs.map(([, x, y, width]) => slab('path',
      [x - width / 2, y - width * 0.3], [x + width / 2, y - width * 0.3],
      [x + width / 2, y], [x - width / 2, y],
    )),
  ];
}

export function pathData(strip: Strip, width: number, height: number) {
  return (
    strip.points
      .map(
        ([x, y], i) =>
          (i ? 'L' : 'M') + ((x * width) / 100).toFixed(2) + ' ' + ((y * height) / 100).toFixed(2),
      )
      .join('') + (strip.closed ? 'Z' : '')
  );
}

// The 2.2 aspect corresponds to the portrait reference phone. A modest inset
// on exposed boardwalks keeps feet on timber when navigating near the shore.
export function covers(s: Strip, x: number, y: number) {
  // Avoid walking an entire spline for each distant navigation cell.
  const [left, right, top, bottom] = s.bounds;
  if (x < left || x > right || y < top || y > bottom) return false;
  let inside = false;
  for (let i = 0; i < s.points.length; i++) {
    if (i === 0 && !s.closed) continue;
    const [a, b] = s.points[i === 0 ? s.points.length - 1 : i - 1]!,
      [c, d] = s.points[i]!;
    if (s.filled) {
      if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) inside = !inside;
    } else {
      const dx = c - a,
        dy = (d - b) * 2.2;
      const u = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * 2.2 * dy) / (dx * dx + dy * dy || 1)));
      const radius = s.wide / 2 - (s.material === 'wood' ? 0.35 : 0);
      if ((x - a - dx * u) ** 2 + ((y - b) * 2.2 - dy * u) ** 2 <= radius ** 2) return true;
    }
  }
  return inside;
}

export function materialAt(theme: number, x: number, y: number) {
  const lines = plans[theme]!;
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i]!;
    if (covers(l, x * 100, y * 100)) return l.material;
  }
  return undefined;
}
