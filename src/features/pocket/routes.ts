import manifest from '../../../assets/manifests/limezu.json';
import type { Vector2 } from '../../contracts/world';
import { findPath, type NavigationGrid } from '../../engine/pathfinding/navigationGrid';
import { materialAt } from './plans';
import { banks } from './geography';
import { lifeFor, propsFor } from './scenery';
import { indoorScenes } from './indoor';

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
  const inside = indoorScenes[theme];
  const objects = [...propsFor(theme), ...lifeFor(theme)].filter(
    ([name, , , w]) => name !== 'hoops' && name !== 'soccer' && !name.startsWith('butterfly') && w >= 2.1,
  );
  const visits = new Set<number>();
  const center = (i: number) => ({ x: ((i % columns) + 0.5) / columns, y: (Math.floor(i / columns) + 0.5) / rows });
  const blocked = Array.from({ length: columns * rows }, (_, i) => {
    const x = ((i % columns) + 0.5) / columns,
      y = (Math.floor(i / columns) + 0.5) / rows;
    const { left, right } = banks(theme, y);
    if (y < 0.235 || y > 0.83 || x < left + 0.035 || x > right - 0.035) return true;
    if (Math.abs(x - 0.5) < 0.056 && Math.abs(y - 0.5) < 0.021) return true;
    const paving = materialAt(theme, x, y);
    if (paving === 'water') return true;
    // Downtown has traffic, so everyone uses the crossings.
    if (theme === 1 && paving === 'road' && Math.abs(x - 0.5) > 0.055) return true;
    if (inside?.walls?.some((wall) => x > wall.x / 100 - 0.01 && x < (wall.x + wall.width) / 100 + 0.01 &&
      y > wall.base / 100 - 0.034 && y < wall.base / 100 + 0.004)) return true;
    let visit = !!paving && i % 3 === 0;
    for (const [name, cx, base, w] of objects) {
      const dx = Math.abs(x - cx / 100),
        dy = y - base / 100;
      if (dx < w / 200 + 0.006 && dy > -Math.min(0.32, w * 0.0045 * (tallBuildings[name] ?? 1)) && dy < 0.009)
        return true;
      if (dx < 0.045 && dy >= 0.014 && dy < 0.04) visit = true;
    }
    if (visit) visits.add(i);
    return false;
  });
  // Ground cut off from the middle is closed, so nobody ever starts or lands where they can't walk home.
  const middle = Math.floor(0.54 * rows) * columns + Math.floor(columns / 2);
  const open = blocked.flatMap((shut, i) => (shut ? [] : [i]));
  const from = (i: number) => Math.hypot((i % columns) - (middle % columns), Math.floor(i / columns) - Math.floor(middle / columns));
  const reached = new Set(open.length ? [open.reduce((best, i) => (from(i) < from(best) ? i : best))] : []);
  for (const i of reached) {
    const column = i % columns;
    for (const next of [i - columns, i + columns, ...(column ? [i - 1] : []), ...(column < columns - 1 ? [i + 1] : [])])
      if (blocked[next] === false) reached.add(next);
  }
  for (const i of open) if (!reached.has(i)) blocked[i] = true;
  const kept = open.filter((i) => reached.has(i));
  const cells: Vector2[] = kept.map(center), stops: Vector2[] = kept.filter((i) => visits.has(i)).map(center);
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
/** Where free characters start: all over the place, close to the things there are to do, never two together. */
export function freeStarts(map: WalkingMap, count: number) {
  const starts: Vector2[] = [];
  for (let i = 0; i < count; i++) {
    const far = Math.sqrt((i + 1.5) / 16), turn = i * 2.4;
    const wish = { x: 0.5 + Math.cos(turn) * far * 0.4, y: 0.53 + Math.sin(turn) * far * 0.27 };
    const room = map.cells.filter((p) => starts.every((q) => dist(p, q) > 0.05));
    starts.push(nearestCell(room.length ? { ...map, cells: room } : map, wish));
  }
  return starts;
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
// Animate between turns rather than stopping and starting at every cell.
const turnsOf = (route: Vector2[], from: Vector2) => route.filter((p, i) => {
  if (!i) return dist(p, from) > 0.005;
  const prev = route[i - 1]!,
    next = route[i + 1];
  return !next || !(next.x === prev.x || next.y === prev.y);
});
/** The way to one exact place, or nothing when it can't be reached. */
export function routeTo(map: WalkingMap, from: Vector2, to: Vector2) {
  const start = nearestCell(map, from);
  if (start.x === to.x && start.y === to.y) return turnsOf([start], from);
  const path = findPath(map.grid, start, to);
  return path?.length ? turnsOf([start, ...path], from) : undefined;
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
    return turnsOf([start, ...path], from);
  }
  return [];
}
