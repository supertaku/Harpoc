import type { Vector2 } from '../../contracts/world';
import type { WalkingMap } from './routes';

export type Lane = { a: Vector2; b: Vector2; look: { sprite: number } };

// Choose separate clear stretches near the opening view for the mascot and pets.
export function animalLanes(lanes: readonly Lane[]) {
  return [
    { x: 0.5, y: 0.56 },
    { x: 0.38, y: 0.49 },
    { x: 0.61, y: 0.65 },
  ].reduce<Lane[]>((selected, target) => {
    const distance = ({ a, b }: Lane) =>
      Math.hypot((a.x + b.x) / 2 - target.x, ((a.y + b.y) / 2 - target.y) * 2.2);
    const route = [...lanes]
      .filter((lane) => !selected.includes(lane))
      // The mascot and the pets are drawn from the side, so they stroll along a street rather than up it.
      .sort((a, b) => Number(a.a.y !== a.b.y) - Number(b.a.y !== b.b.y) || distance(a) - distance(b))[0];
    if (route) selected.push(route);
    return selected;
  }, []);
}

// Give each street its own short, unobstructed walks, including the outlying blocks.
export function pedestrianLanes(map: WalkingMap, theme: number) {
  const { columns, rows, blocked } = map.grid;
  const lanes: Lane[] = [];
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 8; col++) {
      const j = Math.round((0.244 + row * 0.063) * rows);
      const min = Math.round((0.02 + col * 0.12) * columns);
      const max = Math.min(columns - 1, min + Math.floor(columns * 0.105));
      let best: number[] = [];
      for (const dy of [0, 1, -1, 2, -2]) {
        let run: number[] = [];
        for (let x = min; x <= max; x++) {
          const index = (j + dy) * columns + x;
          if (blocked[index] !== false) {
            run = [];
            continue;
          }
          run.push(index);
          if (run.length > best.length) best = [...run];
        }
      }
      if (best.length < 3) continue;
      const pt = (i: number) => ({
        x: ((i % columns) + 0.5) / columns,
        y: (Math.floor(i / columns) + 0.5) / rows,
      });
      let a = pt(best[0]!),
        b = pt(best[best.length - 1]!);
      // Alternate a few blocks with north/south strolls inside the same clear street.
      if ((row + col + theme) % 3 === 0) {
        const mid = best[Math.floor(best.length / 2)]!;
        const column = [mid - columns, mid, mid + columns, mid + columns * 2];
        if (column.every((cell) => blocked[cell] === false)) {
          a = pt(column[0]!);
          b = pt(column[3]!);
        }
      }
      if (
        lanes.some(
          (other) =>
            a.y < other.b.y + 0.023 &&
            b.y > other.a.y - 0.023 &&
            a.x < other.b.x + 0.025 &&
            b.x > other.a.x - 0.025,
        )
      )
        continue;
      lanes.push({ a, b, look: { sprite: 40 + theme * 80 + row * 8 + col } });
    }
  }
  return lanes;
}

export function passerAt(lane: Lane, tick: number, width: number) {
  const {
    a,
    b,
    look: { sprite },
  } = lane;
  const steps = Math.max(
    1,
    Math.round((Math.hypot(b.x - a.x, (b.y - a.y) * 2.2) * width) / (2.3 + (sprite % 5) * 0.36)),
  );
  const half = steps + 13 + (sprite % 23);
  const time = (tick + sprite * 47) % (half * 2);
  const forward = time < half;
  const fraction = Math.min(1, (time % half) / steps);
  return {
    x: a.x + (b.x - a.x) * (forward ? fraction : 1 - fraction),
    y: a.y + (b.y - a.y) * (forward ? fraction : 1 - fraction),
    vertical: b.y !== a.y,
    walking: fraction < 1,
    forward,
  };
}
