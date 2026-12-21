import manifest from '../../../assets/manifests/limezu.json';
import type { Vector2 } from '../../contracts/world';
import { findPath, type NavigationGrid } from '../../engine/pathfinding/navigationGrid';
import { materialAt } from './plans';
import { banks } from './geography';
import { propsFor, details } from './scenery';
import { isIndoor } from './indoor';

// Tall rooftops cover more than the default square prop footprint.
const tallBuildings: Record<string, number> = {};
for (const { id, dimensions } of manifest.assets) {
  if (id.startsWith('building.')) tallBuildings[id] = Math.max(1, dimensions.height / dimensions.width);
  if (id.startsWith('furniture.')) tallBuildings[id] = dimensions.height / dimensions.width;
}

// Room coordinates are normalized so zoom and phone size never change a route.
export function walkingMap(theme: number) {
  const columns = 55,
    rows = 99;
  const cells: Vector2[] = [],
    stops: Vector2[] = [];
  const objects = [...propsFor(theme), ...(isIndoor(theme) ? [] : details[theme]!)].filter(
    ([name, , , w]) => name !== 'hoops' && name !== 'soccer' && w >= 2.1,
  );
  const blocked = Array.from({ length: columns * rows }, (_, i) => {
    const x = ((i % columns) + 0.5) / columns,
      y = (Math.floor(i / columns) + 0.5) / rows;
    const { left, right } = banks(theme, y);
    if (y < 0.235 || y > 0.83 || x < left + 0.035 || x > right - 0.035) return true;
    if (Math.abs(x - 0.5) < 0.056 && Math.abs(y - 0.5) < 0.021) return true;
    const paving = materialAt(theme, x, y);
    if (paving === 'water') return true;
    let visit = !!paving && i % 3 === 0;
    for (const [name, cx, base, w] of objects) {
      const dx = Math.abs(x - cx / 100),
        dy = y - base / 100;
      if (dx < w / 200 + 0.006 && dy > -Math.min(0.32, w * 0.0045 * (tallBuildings[name] ?? 1)) && dy < 0.009)
        return true;
      if (dx < 0.045 && dy >= 0.014 && dy < 0.04) visit = true;
    }
    cells.push({ x, y });
    if (visit) stops.push({ x, y });
    return false;
  });
  const grid: NavigationGrid = {
    columns,
    rows,
    tileSize: { x: 1 / columns, y: 1 / rows },
    origin: { x: 0, y: 0 },
    blocked,
  };
  return { cells, stops, grid };
}

export type WalkingMap = ReturnType<typeof walkingMap>;
const dist = (p: Vector2, q: Vector2) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.8);
export function nearestCell(map: WalkingMap, from: Vector2) {
  return map.cells.reduce((best, p) => (dist(p, from) < dist(best, from) ? p : best));
}
// Keep login holders near the pad or the place where the user dropped them.
// Public pedestrians still occupy the whole map.
export function nearHome(map: WalkingMap, anchor: Vector2) {
  const central = Math.abs(anchor.x - 0.5) < 0.15 && Math.abs(anchor.y - 0.5) < 0.14;
  const home = central ? { x: 0.5, y: 0.5 } : anchor;
  const inside = (p: Vector2) =>
    Math.abs(p.x - home.x) < (central ? 0.155 : 0.115) && Math.abs(p.y - home.y) < (central ? 0.121 : 0.086);
  const cells = map.cells.filter(inside);
  return cells.length > 8 ? { ...map, cells, stops: map.stops.filter(inside) } : map;
}
export function planWalk(map: WalkingMap, from: Vector2, occupied: Vector2[], random = Math.random) {
  const start = nearestCell(map, from);
  for (let attempt = 0; attempt < 14; attempt++) {
    const choices = attempt < 6 && map.stops.length && random() < 0.6 ? map.stops : map.cells;
    const to = choices[Math.floor(random() * choices.length)]!;
    if (dist(to, from) < 0.065 || dist(to, from) > 0.31 || occupied.some((p) => dist(to, p) < 0.074))
      continue;
    const path = findPath(map.grid, start, to);
    if (!path?.length) continue;
    // Avoid crossing another resident's badge or the landing pad. If already
    // close to someone, allow a step away instead of trapping the two together.
    if (
      path.some((step) =>
        occupied.some(
          (p) =>
            Math.abs(step.x - p.x) < 0.037 &&
            Math.abs(step.y - p.y) < 0.038 &&
            dist(step, p) < dist(start, p),
        ),
      )
    )
      continue;
    const route = [start, ...path];
    // Animate between turns rather than stopping and starting at every cell.
    return route.filter((p, i) => {
      if (!i) return dist(p, from) > 0.005;
      const prev = route[i - 1]!,
        next = route[i + 1];
      return !next || !(next.x === prev.x || next.y === prev.y);
    });
  }
  return [];
}
