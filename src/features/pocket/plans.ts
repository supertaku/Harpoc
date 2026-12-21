// Coordinates are percentages of the whole district. At the default camera the
// visible square in this coordinate system spans roughly 30..70 on both axes.
export type Point = [number, number];
import { indoorScenes } from './indoor';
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
function strip(material: Material, wide: number, points: Point[], closed = false, filled = false): Strip {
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
const lane = (width: number, ...points: Point[]) => strip('path', width, points);
const slab = (material: Material, ...points: Point[]) => strip(material, 0, points, true, true);
const dock = (width: number, ...points: Point[]) => strip('wood', width, points);
function oval(material: Material, cx: number, cy: number, rx: number, ry: number, wide = 0, steps = 48) {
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
function bend(material: Material, width: number, ...p: Point[]) {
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
const trail = (w: number, ...p: Point[]) => bend('path', w, ...p);
const road = (w: number, ...p: Point[]) => strip('road', w, p);
const glass = (w: number, ...p: Point[]) => strip('glass', w, p);

export const plans: Strip[][] = [
  // Meadow. Orchard bends, a fork around the apple grove and a creek at the foot of the hill.
  [
    trail(6, [50, 20], [55, 29], [43, 36], [42, 44], [52, 51], [58, 59], [45, 68], [47, 78], [50, 90]),
    trail(4, [0, 50], [19, 45], [29, 36], [43, 36]),
    trail(4.6, [22, 43], [28, 54], [40, 58], [54, 53]),
    trail(5, [100, 50], [84, 55], [73, 48], [66, 42], [57, 40], [42, 44]),
    bend('water', 6, [0, 63], [20, 62], [34, 68], [46, 72], [68, 70], [86, 76], [100, 74]),
    dock(7, [47, 66], [45, 70], [45, 76]),
    trail(4, [68, 70], [74, 63], [82, 55]),
  ],
  // Downtown. A diagonal transit boulevard with offset junctions and a pedestrian arcade.
  [
    strip('stone', 14, [
      [0, 65],
      [20, 62],
      [40, 55],
      [60, 45],
      [81, 36],
      [99, 34],
    ]),
    road(9, [0, 65], [20, 62], [40, 55], [60, 45], [81, 36], [99, 34]),
    road(6, [0, 50], [25, 50], [25, 60]),
    road(7, [50, 20], [50, 29], [38, 29], [38, 55.8]),
    road(7, [68, 41.5], [68, 66], [50, 66], [50, 90]),
    road(6, [68, 50], [100, 50]),
    strip('stone', 5, [
      [38, 40],
      [51, 40],
      [60, 45],
    ]),
    strip('stone', 5, [
      [40, 55],
      [47, 59],
      [68, 59],
    ]),
  ],
  // Orbit. Nested polygonal docking rings with four staggered airlocks.
  [
    glass(6, [50, 20], [50, 28], [34, 36], [34, 42]),
    glass(6, [0, 50], [17, 50], [26, 55], [35, 55]),
    glass(6, [100, 50], [83, 50], [74, 45], [65, 45]),
    glass(6, [50, 90], [50, 73], [67, 64], [67, 57]),
    oval('glass', 50, 50, 25, 14, 4.8, 8),
    oval('stone', 50, 50, 16.5, 9, 0, 8),
    oval('glass', 50, 50, 13, 6.7, 2.2, 8),
    glass(4, [32, 40], [41, 45]),
    glass(4, [59, 55], [68, 60]),
    oval('glass', 50, 50, 6, 3.2, 0, 6),
  ],
  // Picnic Park. The running trail wraps around a small lake, with a fishing pier.
  [
    oval('water', 36, 48, 10.5, 7),
    oval('water', 32, 54, 8, 4.8),
    trail(
      5,
      [50, 20],
      [42, 29],
      [26, 34],
      [17, 45],
      [19, 56],
      [32, 64],
      [48, 59],
      [51, 50],
      [50, 41],
      [39, 36],
      [28, 36],
    ),
    trail(5, [0, 50], [17, 50]),
    trail(4, [100, 50], [80, 48], [73, 39], [62, 37], [50, 41]),
    trail(5, [47, 60], [59, 67], [62, 76], [50, 90]),
    trail(3.6, [58, 66], [77, 59], [80, 48]),
    dock(4, [44, 57], [38, 53], [38, 50]),
  ],
  // Hoops. Running lanes around a regulation court with tunnels to the bleachers.
  [
    oval('track', 50, 51, 26, 21, 8),
    lane(7, [0, 50], [24, 50]),
    lane(7, [76, 50], [100, 50]),
    lane(6, [50, 20], [61, 24], [61, 32]),
    lane(6, [50, 90], [38, 83], [38, 70]),
  ],
  // Sunset Pier. An irregular eastern shoreline. The central timber jetty has finger piers.
  [
    slab(
      'water',
      [74, 18],
      [71, 31],
      [59, 36],
      [53, 42],
      [56, 47],
      [48, 56],
      [52, 60],
      [64, 67],
      [68, 76],
      [61, 85],
      [100, 85],
      [100, 18],
    ),
    slab('water', [0, 84], [100, 84], [100, 101], [0, 101]),
    trail(5, [50, 20], [41, 31], [45, 40], [38, 51], [31, 57], [41, 71], [50, 80]),
    trail(4, [0, 50], [22, 48], [38, 51]),
    dock(8, [37, 51], [52, 51], [56, 49], [96, 49]),
    dock(6, [63, 49], [63, 37]),
    dock(6, [72, 49], [72, 60]),
    dock(4, [85, 49], [85, 40]),
    dock(5, [50, 80], [50, 96]),
    slab('wood', [46, 47], [56, 47], [56, 54], [46, 54]),
  ],
  // Market. Three alternating aisles with widened ends for vendor carts.
  [
    lane(
      7,
      [50, 20],
      [50, 29],
      [25, 29],
      [25, 39],
      [71, 39],
      [71, 50],
      [29, 50],
      [29, 62],
      [65, 62],
      [65, 73],
      [50, 73],
      [50, 90],
    ),
    lane(5, [0, 50], [15, 50], [25, 39]),
    lane(5, [100, 50], [85, 50], [71, 50]),
    strip('clay', 4, [
      [39, 39],
      [39, 50],
    ]),
    strip('clay', 4, [
      [58, 50],
      [58, 62],
    ]),
    slab('stone', [61, 36], [78, 36], [78, 43], [61, 43]),
    slab('stone', [21, 59], [37, 59], [37, 66], [21, 66]),
  ],
  // Pine Camp. A switchback climbs the ridge and crosses the river on timber trestles.
  [
    bend('water', 7, [-3, 39], [18, 40], [30, 45], [44, 44], [58, 40], [71, 42], [105, 36]),
    trail(
      5,
      [50, 20],
      [60, 28],
      [68, 32],
      [59, 37],
      [39, 39],
      [32, 42],
      [39, 47],
      [59, 52],
      [68, 56],
      [60, 60],
      [36, 64],
      [29, 69],
      [45, 76],
      [50, 90],
    ),
    trail(4, [0, 50], [19, 54], [39, 47]),
    trail(4, [100, 50], [84, 57], [68, 56]),
    dock(6, [32, 41], [34, 44], [39, 47]),
    dock(4, [71, 38], [72, 46]),
    trail(3.8, [68, 32], [71, 38]),
    trail(4, [72, 46], [66, 55]),
  ],
  // Campus. A formal quad with a library walk, open lawn and diagonal shortcut.
  [
    strip(
      'stone',
      6,
      [
        [36, 37],
        [64, 37],
        [64, 61],
        [36, 61],
      ],
      true,
    ),
    lane(5, [50, 20], [50, 30], [36, 37]),
    lane(5, [0, 50], [20, 50], [20, 43], [36, 43]),
    lane(5, [100, 50], [83, 50], [83, 56], [64, 56]),
    lane(6, [50, 90], [50, 71], [64, 61]),
    lane(3.8, [36, 61], [64, 37]),
    slab('stone', [41, 33], [59, 33], [59, 39], [41, 39]),
  ],
  // Sugar Lane. Three distinct café terraces fan out from the patisserie.
  [
    trail(8, [50, 20], [61, 29], [56, 37], [48, 45], [50, 50], [60, 56], [56, 64], [40, 74], [50, 90]),
    trail(5, [0, 50], [17, 48], [34, 41], [48, 45]),
    trail(5, [100, 50], [82, 56], [60, 56]),
    oval('path', 36, 41, 10, 4.9),
    oval('path', 59, 56, 12, 5.4),
    oval('path', 40, 69, 9, 5),
    trail(3.7, [36, 41], [27, 52], [34, 63], [40, 69]),
  ],
  // Mushroom Wood. Glades linked by a necklace of stepping stones.
  [
    trail(3.8, [50, 20], [39, 31], [35, 41], [47, 45], [50, 50], [42, 55], [43, 64], [60, 75], [50, 90]),
    trail(3.5, [0, 50], [15, 59], [28, 60], [42, 55]),
    trail(3.6, [100, 50], [87, 42], [66, 40], [58, 44], [50, 50]),
    oval('path', 37, 40, 9, 5),
    oval('path', 45, 62, 10, 6),
    oval('path', 64, 40, 7, 4),
    ...Array.from({ length: 13 }, (_, i) =>
      oval('stone', 62 + 4 * Math.sin(i * 0.48), 44 + i * 1.68, 1.8, 0.76),
    ),
  ],
  // Rescue Bay. An ambulance apron, a U-shaped service road and a rooftop landing circle.
  [
    slab('stone', [21, 28], [75, 28], [75, 43], [21, 43]),
    road(8, [50, 20], [50, 33], [28, 33], [28, 57], [40, 63], [63, 63], [73, 58], [73, 37], [100, 37]),
    road(6, [0, 50], [28, 50]),
    road(6, [73, 50], [100, 50]),
    road(6, [50, 90], [50, 63]),
    strip('stone', 7, [
      [28, 50],
      [41, 50],
    ]),
    strip('stone', 6, [
      [60, 52],
      [73, 55],
    ]),
    oval('road', 50, 49, 13, 6.4),
    oval('track', 50, 49, 11, 5.4, 1.3),
  ],
  // Sanctuary. A secluded stone garden, reflecting pools and four guarded approaches.
  [
    oval('water', 29, 51, 10, 5),
    oval('water', 71, 51, 10, 5),
    oval('glass', 50, 50, 20, 15, 4),
    oval('stone', 50, 50, 11, 8),
    glass(5, [50, 20], [50, 35]),
    glass(5, [50, 65], [50, 90]),
    glass(5, [0, 50], [18, 50], [24, 62], [37, 62]),
    glass(5, [100, 50], [82, 50], [76, 62], [63, 62]),
    glass(4, [50, 37], [50, 63]),
    glass(4, [34, 50], [66, 50]),
  ],
];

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
