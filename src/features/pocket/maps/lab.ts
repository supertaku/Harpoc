import type { Vector2 } from '../../../contracts/world';
import type { Look } from '../duets';
import type { Point, Strip } from '../strips';
import { board, floor, glass, inside, live, put, round, run, tiles, wall, type Floor, type Piece, type Place, type Wall } from './board';

// Where everyone who was brought in waits: a lab half as wide again as the screen and just as much taller. Behind the
// hall with the portals are a chemistry room, a scanning room, a control centre, servers, a greenhouse, a robot
// workshop and a lobby. One picture pixel is as big as in every other place.
export const lab = { width: 320, height: (320 * board.height) / board.width } as const;
/** A place's own pixels, seen from the board the other places are drawn on. */
export const labScale = board.width / lab.width;
/** From the lab's picture pixels to fractions of the lab. */
export const inLab = ([x, y]: Point): Vector2 => ({ x: x / lab.width, y: y / lab.height });

export type Face = 'south' | 'west' | 'east';
/** Where somebody waits, and how. They stay there: they breathe, read, scroll and look around. `tuck` hides their legs behind a bench. */
export type LabSpot = { x: number; y: number; face: Face; look: Look; tuck?: number };
const at = (x: number, y: number, face: Face = 'south', look: Look = 'stand', tuck?: number): LabSpot => ({ x, y, face, look, ...(tuck ? { tuck } : {}) });

type Room = { name: string; spots: LabSpot[] };
/** Every room with its spots, the ones nearest to the portals first. Spots that follow each other are close together. */
export const labRooms: readonly Room[] = [
  { name: 'hall', spots: [
    at(26, 116), at(38, 152), at(50, 114), at(63, 150), at(75, 118), at(88, 154), at(100, 122), at(113, 157), at(126, 125), at(140, 161),
    at(180, 161), at(194, 125), at(207, 157), at(220, 122), at(232, 154), at(245, 118), at(257, 150), at(270, 114), at(282, 152), at(294, 116),
  ] },
  { name: 'chemistry', spots: [
    at(15, 262), at(38, 268, 'south', 'stand', 9), at(61, 268, 'south', 'read', 9), at(84, 268, 'south', 'stand', 9), at(108, 262),
    at(14, 304, 'east'), at(36, 330), at(24, 366), at(59, 326), at(48, 370), at(82, 331), at(72, 367), at(106, 300, 'west'), at(106, 342), at(96, 376), at(121, 372, 'west'),
  ] },
  { name: 'scanning', spots: [
    at(238, 262, 'west'), at(262, 256), at(250, 298, 'west'), at(274, 294), at(198, 304, 'east'), at(222, 310), at(306, 302, 'west'), at(296, 338),
    at(210, 348), at(234, 344), at(258, 340), at(270, 376), at(246, 380), at(222, 384), at(197, 388), at(306, 376),
  ] },
  { name: 'control', spots: [
    at(118, 422, 'east'), at(140, 412), at(160, 406), at(180, 412), at(202, 422, 'west'), at(212, 456, 'west'), at(210, 496, 'west', 'phone'), at(186, 508),
    at(160, 516), at(134, 508), at(110, 496, 'east', 'phone'), at(108, 456, 'east'),
  ] },
  { name: 'servers', spots: [at(14, 468), at(37, 472), at(60, 468), at(82, 473, 'west'), at(84, 512, 'west'), at(63, 507), at(43, 512, 'south', 'phone')] },
  { name: 'greenhouse', spots: [at(240, 462), at(262, 466), at(284, 462), at(306, 467, 'west'), at(310, 508, 'west'), at(288, 504), at(240, 505, 'east', 'read')] },
  { name: 'workshop', spots: [
    at(172, 602), at(196, 598), at(218, 604), at(242, 600), at(266, 604), at(290, 600), at(308, 636, 'west'), at(286, 642), at(160, 640, 'east'), at(184, 644),
    at(210, 640, 'south', 'stand', 8), at(234, 640, 'south', 'stand', 8), at(172, 682), at(196, 686), at(222, 688), at(246, 684), at(270, 688), at(293, 683), at(313, 689, 'west'),
  ] },
  { name: 'lobby', spots: [
    at(20, 598, 'east', 'sit'), at(58, 598, 'west', 'sit'), at(84, 598, 'east', 'sit'), at(122, 598, 'west', 'sit'), at(20, 634, 'east', 'sit'), at(58, 634, 'west', 'sit'),
    at(84, 636), at(108, 632), at(132, 638), at(72, 676), at(96, 680), at(120, 676), at(141, 682),
  ] },
  // Only when it gets really busy
  { name: 'corridor', spots: [
    at(147, 200), at(171, 206, 'west'), at(149, 240, 'east'), at(172, 247), at(147, 281), at(170, 288, 'west'), at(149, 322, 'east'), at(171, 329), at(147, 363), at(171, 370),
  ] },
];
export const labSpots = labRooms.reduce((sum, { spots }) => sum + spots.length, 0);

export type Portal = { x: number; y: number };
const wallBase = 66;
/** The hall has this many portals side by side. */
export const portalsInHall = 7;
// For towns that had more places than that before there was a limit.
const elsewhere: readonly Portal[] = [
  { x: 24, y: 232 }, { x: 118, y: 232 }, { x: 300, y: 228 }, { x: 24, y: 446 }, { x: 300, y: 446 }, { x: 300, y: 574 }, { x: 176, y: 574 }, { x: 118, y: 574 },
  { x: 160, y: 390 }, { x: 160, y: 232 },
];
export const mostPortals = portalsInHall + elsewhere.length;
/** Where the portals stand, their feet in picture pixels: next to each other in the hall. */
export function portalSpots(count: number): Portal[] {
  const back = Math.min(portalsInHall, count), gap = Math.min(58, 291 / Math.max(1, back));
  return Array.from({ length: Math.min(count, mostPortals) }, (_, i) => (i < back
    ? { x: Math.round(lab.width / 2 + (i - (back - 1) / 2) * gap), y: wallBase + 1 } : elsewhere[i - back]!));
}
/** Pip waits on the round platform in the hall, to show newcomers around. */
export const pipSpot: Point = [160, 138];
/** The way out, in the corner at the bottom left. */
export const labExit: Point = [28, 684];

type Bit = readonly [id: string, x: number, y: number, moves?: 'moves'];
const furniture: readonly Bit[] = [
  // Chemistry: shelves along the wall and a long bench in the middle
  ['lab.shelf.bottles', 24, 230], ['lab.sink', 58, 226], ['lab.film', 82, 216], ['lab.shelf.mixed', 118, 230], ['lab.extinguisher', 97, 220],
  ['lab.counter.bottles', 45, 298], ['lab.counter', 77, 298], ['lab.balance', 77, 284], ['lab.dishes', 62, 283], ['lab.bin', 8, 350],
  // Scanning: the big ring, a bed behind a curtain, and pictures on the wall
  ['scanner', 206, 266, 'moves'], ['lab.film', 236, 212], ['headscan', 252, 220, 'moves'], ['lab.cabinet', 282, 226], ['lab.bed', 306, 268], ['lab.curtain', 284, 250], ['lab.desk.left', 192, 352], ['lab.scale', 312, 344],
  // The control centre: a big wall of screens on a round floor
  ['screens', 160, 470, 'moves'], ['lab.plant', 100, 408], ['lab.plant', 220, 408],
  // Servers, humming in the dark
  ['server', 10, 434, 'moves'], ['server', 26, 434, 'moves'], ['server', 42, 434, 'moves'], ['server', 58, 434, 'moves'], ['server', 74, 434, 'moves'], ['server', 10, 516, 'moves'], ['server', 26, 516, 'moves'], ['lab.warning', 88, 420],
  // The greenhouse
  ['plant.big', 246, 436], ['lab.plant.wide', 278, 434], ['palm', 306, 434], ['aquarium', 264, 508, 'moves'], ['flowers', 224, 446], ['lab.plant', 316, 482], ['flowers', 288, 476],
  // The workshop, with robots in every state
  ['lab.robot', 174, 566], ['lab.robot.cart', 206, 564], ['lab.monitors', 240, 568], ['lab.shelf.boxes', 274, 566], ['lab.crates.tall', 298, 566], ['lab.crates', 312, 566],
  ['lab.table.lamp', 222, 664], ['robot', 256, 662, 'moves'], ['lab.crates', 312, 660], ['lab.trolley', 152, 670],
  // The lobby
  ['lab.reception', 88, 566], ['lab.board', 60, 546], ['lab.vending', 20, 566], ['lab.water', 46, 568], ['lab.plant', 122, 568],
  ['lab.chair.east', 20, 600], ['lab.chair.west', 58, 600], ['lab.table.low', 39, 604], ['lab.chair.east', 84, 600], ['lab.chair.west', 122, 600], ['lab.table.low', 103, 604],
  ['lab.chair.east', 20, 636], ['lab.chair.west', 58, 636], ['lab.table.low', 39, 640], ['lab.plant.wide', 56, 690],
];

const shrink = ([id, x, y, width, turned]: Piece): Piece => [id, x * labScale, y * labScale, width * labScale, turned];
const thin = (part: Strip): Strip => ({ ...part, wide: part.wide * labScale, points: part.points.map(([x, y]): Point => [x * labScale, y * labScale]) });
const small = <T extends Floor | Wall | ReturnType<typeof glass>>(part: T): T => ({
  ...part, x: part.x * labScale, width: part.width * labScale,
  ...('base' in part ? { base: part.base * labScale } : { y: part.y * labScale, height: part.height * labScale }),
});
const known = new Map<number, Place>();

/** The lab with this many portals in it. */
export function labPlace(portals: number): Place {
  const ready = known.get(portals);
  if (ready) return ready;
  const taken = portalSpots(portals), back = taken.slice(0, portalsInHall), extra = taken.slice(portalsInHall);
  // What stands where one more portal has to go makes room for it.
  const kept = furniture.filter(([, x, y]) => !extra.some((portal) => Math.abs(portal.x - x) < 24 && y - portal.y < 6 && portal.y - y < 24));
  // Something on the wall between two portals, as long as there is room for it.
  const wide = back.length > 1 ? back[1]!.x - back[0]!.x : 60, signs = ['lab.clock', 'lab.list', 'lab.warning', 'lab.extinguisher'];
  const between = wide < 52 ? [] : back.slice(1).map(({ x }, i) => inside(signs[i % signs.length]!, x - Math.round(wide / 2), wallBase - 6));
  const first = back[0]?.x ?? 160, ends = [first / 2 - 8, lab.width - first / 2 + 8].filter((x) => x > 28 && x < lab.width - 28);
  const place: Place = {
    indoor: true, ground: '#C9D2DE', callers: ['🧪'], scale: labScale,
    floors: [
      tiles('lab', 0, wallBase, lab.width, lab.height - wallBase + 1), tiles('bedroom', 0, wallBase + 20, lab.width, 84),
      tiles('kitchen', 0, 214, 132, 172), tiles('office', 184, 210, 136, 186), tiles('booth', 0, 422, 92, 104), floor('terrain.grass.default', 230, 420, 90, 106),
      tiles('slate', 152, 554, 168, 140), tiles('cafe', 0, 552, 146, 142),
    ].map(small),
    strips: [
      run('glass', 3, [0, 88], [lab.width, 88]), run('glass', 3, [0, 168], [lab.width, 168]),
      round('glass', 160, 462, 66, 58), round('stone', 160, 464, 38, 26),
      round('glass', 160, 128, 46, 25), round('stone', 160, 128, 27, 14), ...taken.map(({ x, y }) => round('glass', x, y + 11, 13, 5)),
    ].map(thin),
    walls: [
      wall('lab', wallBase, 0, lab.width), wall('kitchen', 214, 0, 132), wall('medical', 210, 184, 136), wall('acoustic', 422, 0, 92), wall('mint', 420, 230, 90),
      wall('office', 554, 152, 168), wall('blue', 552, 0, 146),
    ].map(small),
    glass: [glass(131, 200, 2.5, 116), glass(183, 196, 2.5, 120), glass(91, 408, 2.5, 60), glass(228, 408, 2.5, 60), glass(146, 540, 2.5, 70)].map(small),
    rugs: [inside('rug.slate', 104, 672)].map(shrink),
    pieces: [
      ...ends.map((x) => inside('lab.window', x, wallBase - 5)), ...between,
      ...kept.filter(([, , , moves]) => !moves).map(([id, x, y]) => inside(id, x, y)),
    ].map(shrink),
    life: kept.filter(([, , , moves]) => moves).map(([id, x, y]) => shrink(live(id, x, y))),
    // Nobody walks about in here, so there is nothing for a walk to follow.
    seats: [], ways: [], rhythm: { stay: [0, 0], pace: 46, up: 0, strangers: [0, 0] }, passers: [], scenes: [],
  };
  known.set(portals, place);
  return place;
}

/** How much of the street in front of the lab there is to see, in picture pixels. */
export const labStreetHeight = 190;
const down = board.height / labStreetHeight;
// Pictures get smaller in a place that is less tall than the others. The street isn't one, so they start out bigger.
const outside = ([id, x, y, width, turned]: Piece): Piece => [id, x * labScale, y * down, (width * labScale * lab.height) / labStreetHeight, turned];
const paved = (part: Strip): Strip => ({ ...part, wide: part.wide * labScale, points: part.points.map(([x, y]): Point => [x * labScale, y * down]) });
const laid = (part: Floor): Floor => ({ ...part, x: part.x * labScale, width: part.width * labScale, y: part.y * down, height: part.height * down });
/** What stands in front of the lab, below the lobby and the workshop. */
export const labStreet: Place = {
  ground: '#6FB37A', callers: [], scale: labScale,
  floors: [
    floor('terrain.town.pale', 0, 0, lab.width, 30), floor('terrain.road.asphalt', 0, 30, lab.width, 52), floor('terrain.town.pale', 0, 82, lab.width, 24),
    floor('terrain.grass.default', 0, 106, lab.width, labStreetHeight - 106),
  ].map(laid),
  strips: [
    run('stone', 2, [0, 30], [lab.width, 30]), run('stone', 2, [0, 82], [lab.width, 82]), ...Array.from({ length: 10 }, (_, i) => run('stone', 1.8, [i * 34 + 4, 56], [i * 34 + 20, 56])),
  ].map(paved),
  pieces: [
    ...[72, 102, 184, 214, 244, 306].map((x) => put('hedge', x, 20)), ...[134, 276].map((x) => put('petunia', x, 21)),
    put('taxi', 104, 62), put('carblue', 250, 80), put('mailbox', 24, 104), put('benchlong', 132, 102), put('citylight', 196, 104), put('citylight', 72, 104),
    put('elm', 34, 158), put('oakwide', 116, 172), put('pear', 176, 160), put('elm', 236, 166), put('bush', 292, 140), put('oakwide', 312, 188),
  ].map(outside),
  seats: [], ways: [], rhythm: { stay: [0, 0], pace: 46, up: 0, strangers: [0, 0] }, passers: [], scenes: [],
};

/** From somebody in the lab to the way out: over to the free lane, down, and through the door. */
export function wayOut([x, y]: Point): Point[] {
  const [doorX, doorY] = labExit, last: Point = [doorX, doorY - 2];
  if (Math.hypot(x - doorX, y - doorY) < 40) return [[x, y], [doorX, doorY + 5], last];
  // Down the middle, through the lobby and past the plant.
  const lane = 150, across = 692;
  return y > 540 ? [[x, y], [x, across], [doorX, across], last] : [[x, y], [lane, Math.min(y + 16, 534)], [lane, across], [doorX, across], last];
}
