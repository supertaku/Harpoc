import type { Vector2, Direction } from '../../contracts/world';

// Width, height in viewports and the four chamfers (NW, NE, SE, SW) as fractions.
// Each cut stays outside the four district entrances. Rooms are smaller, to feel cosy.
export const footprints = [
  [3, 3, 0.15, 0.15, 0.12, 0.12],
  [3, 3, 0.04, 0.04, 0.04, 0.04],
  [3, 3, 0.29, 0.29, 0.29, 0.29],
  [3, 3, 0.26, 0.12, 0.24, 0.16],
  [3, 3, 0.08, 0.08, 0.08, 0.08],
  [3, 3, 0.32, 0.18, 0.08, 0.24],
  [3, 3, 0.12, 0.26, 0.12, 0.26],
  [3, 3, 0.31, 0.21, 0.26, 0.09],
  [2, 2, 0, 0, 0, 0],
  [2, 2, 0.01, 0.01, 0.01, 0.01],
  [3, 3, 0.18, 0.31, 0.19, 0.32],
  [3, 3, 0.06, 0.22, 0.22, 0.06],
  [3, 3, 0.22, 0.22, 0.22, 0.22],
  [2, 2, 0.02, 0.02, 0.02, 0.02],
  [2, 2, 0.03, 0.03, 0.03, 0.03],
  [2, 2, 0.05, 0.05, 0.05, 0.05],
  [2, 2, 0.06, 0.06, 0.06, 0.06],
] as const;

export const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
// Side inlets cut into the shoreline outside the east/west crossing.
// [side, center, half length, depth, squared]
const inlets: readonly (readonly [0 | 1, number, number, number, boolean][])[] = [
  [],
  [],
  [
    [0, 0.32, 0.1, 0.14, true],
    [1, 0.32, 0.1, 0.14, true],
    [0, 0.68, 0.1, 0.14, true],
    [1, 0.68, 0.1, 0.14, true],
  ],
  [[0, 0.67, 0.12, 0.18, false]],
  [],
  [
    [0, 0.35, 0.1, 0.23, false],
    [1, 0.71, 0.13, 0.22, false],
  ],
  [[1, 0.67, 0.09, 0.19, true]],
  [
    [0, 0.35, 0.1, 0.14, false],
    [0, 0.68, 0.1, 0.13, false],
  ],
  [],
  [],
  [
    [0, 0.36, 0.09, 0.17, false],
    [1, 0.64, 0.1, 0.17, false],
  ],
  [[0, 0.32, 0.11, 0.12, true]],
  [],
  [],
  [],
  [],
  [],
];

export function banks(theme: number, y: number) {
  const [, , nw, ne, se, sw] = footprints[theme]!;
  let left = Math.max(0, nw - y, sw + y - 1);
  let right = Math.min(1, 1 - ne + y, 2 - se - y);
  for (const [side, center, length, depth, square] of inlets[theme]!) {
    const distance = Math.abs(y - center) / length;
    if (distance >= 1) continue;
    const cut = square ? depth : depth * Math.sqrt(1 - distance ** 2);
    if (side === 0) left = Math.max(left, cut);
    else right = Math.min(right, 1 - cut);
  }
  return { left, right };
}

export function shoreline(theme: number, width: number, height: number) {
  let west = 'M0 0',
    east = 'M' + width + ' 0';
  for (let i = 0; i <= 100; i++) {
    const { left, right } = banks(theme, i / 100);
    const y = Math.round((i * height) / 100);
    west += 'V' + y + 'H' + Math.round(left * width);
    east += 'V' + y + 'H' + Math.round(right * width);
  }
  return west + 'H0Z ' + east + 'H' + width + 'Z';
}

export function ground(theme: number, p: Vector2) {
  const y = clamp(p.y, 0.26, 0.83);
  const { left, right } = banks(theme, y);
  return { x: clamp(p.x, Math.max(0.08, left + 0.05), Math.min(0.92, right - 0.05)), y };
}
export function exitAt({ x, y }: Vector2): Direction | undefined {
  if (x <= 0.055) return 'west';
  if (x >= 0.945) return 'east';
  if (y <= 0.22) return 'north';
  if (y >= 0.88) return 'south';
}
export function arrival(d: Direction): Vector2 {
  return {
    x: d === 'west' ? 0.84 : d === 'east' ? 0.16 : 0.5,
    y: d === 'north' ? 0.77 : d === 'south' ? 0.32 : 0.55,
  };
}
