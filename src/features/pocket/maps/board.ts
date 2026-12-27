import manifest from '../../../../assets/manifests/limezu.json';
import type { Direction, Vector2 } from '../../../contracts/world';
import { ENVIRONMENT_ANIMATIONS } from '../../../engine/animation/environmentAnimations';
import type { Look } from '../duets';
import type { Gesture } from '../gestures';
import type { Step } from '../steps';
import { bend, strip, type Material, type Point, type Strip } from '../strips';

// Every place fits one phone screen and has twelve spots that never move. Places are laid out in picture
// pixels on a board this big, and handed to the painter in percent, so they fit every phone.
export const board = { width: 216, height: 468 } as const;
export const dot = { x: 100 / board.width, y: 100 / board.height };
export const spot = (x: number, y: number): Vector2 => ({ x: x * dot.x, y: y * dot.y });
// The buttons at the top, and Pip's card and the menu at the bottom, may cover what is above and below these two lines. No spot, icon or name is there.
export const clear = { top: 45, bottom: 378 } as const;

// Picture, middle, bottom edge and width. The last one turns it to face the other way.
export type Piece = [string, number, number, number, boolean?];
const widths = new Map(manifest.assets.map(({ id, dimensions }) => [id, dimensions.width]));
/** Any picture at its own size, so people and things always match. Names without a dot are town props. */
export const put = (id: string, x: number, y: number): Piece =>
  [id, x * dot.x, y * dot.y, (widths.get(id.includes('.') ? id : 'prop.town.' + id) ?? 16) * dot.x];
export const inside = (name: string, x: number, y: number) => put('furniture.indoor.' + name, x, y);
export const home = (name: string, x: number, y: number) => put('furniture.town.' + name, x, y);
/** The same picture, facing the other way. */
export const flip = ([id, x, y, width]: Piece): Piece => [id, x, y, width, true];
export const building = (name: string, x: number, y: number) => put('building.town.' + name, x, y);
export const lamp = (x: number, y: number) => put('furniture.lamp.floor.blue', x, y);
/** A moving picture. */
export const live = (id: string, x: number, y: number): Piece =>
  [id, x * dot.x, y * dot.y, ENVIRONMENT_ANIMATIONS['environment.' + id]!.frames[0]!.width * dot.x];
export const line = (id: string, y: number, xs: readonly number[]) => xs.map((x) => put(id, x, y));

/** How someone sits or stands at a spot. `tuck` hides that many rows of the picture behind a desk or table. */
export type Pose = {
  look: Look;
  face: Direction;
  tuck?: number;
  // On a playground toy: the moving picture it belongs to, and how they move with it.
  toy?: 'swing' | 'pony' | 'trampoline';
  move?: Gesture;
  // Goes up and down with this end of the seesaw.
  ride?: 'left' | 'right';
};
export type Act = (random: () => number) => Step[];
export type Seat = Vector2 & {
  pose: Pose;
  // The way out from behind the desk.
  out: Vector2[];
  // One of these at a time, over and over.
  acts: Act[];
  // What gets them up from here. Nobody else goes there while they are out.
  trips: Trip[];
};
/** Something worth getting up for: where it is, what they do there, and what they do once they are back. */
export type Trip = Vector2 & { steps: Act; then?: Act };
/** How people move here. An office sits still between trips, a street never does. */
export type Rhythm = {
  // Seconds between two trips of the same person.
  stay: [number, number];
  // Picture pixels in a second.
  pace: number;
  // How many people can be up at the same time, so most spots are never empty.
  up: number;
  // Seconds between two strangers who pass through.
  strangers: [number, number];
};
/** Somebody without a login who only comes through. `stops` says what they do at which point of their way. */
export type Passer = { way: Point[]; stops?: Record<number, Act>; pace?: number };
/** Something that crosses the picture in a scene. `at` lists when it is where: milliseconds, then picture pixels. */
export type Thing = { emoji?: string; picture?: Piece[0]; flip?: boolean; at: [number, number, number][] };
/** A moment the whole place shares. Everyone in the cast plays their own part from the same second on, and the rest carry on. */
export type Scene = {
  name: string;
  cast: Record<number, Step[]>;
  things?: Thing[];
  // From when to when the lights are low, in milliseconds, and how dark it gets, from 0 to 1.
  dim?: [number, number, number];
  // Pools of light that stay on while the rest is dim: middle and size, in picture pixels.
  glow?: [number, number, number][];
};

// A floor of 16-pixel tiles. `soft` lets the colour of the place shine through.
export type Floor = { x: number; y: number; width: number; height: number; tile: string; soft?: number };
export type Wall = { x: number; width: number; base: number; wall: string };
export type Place = {
  indoor?: boolean;
  ground: string;
  path?: string;
  // How big a picture pixel is here, for a place that is bigger than the screen.
  scale?: number;
  floors: Floor[];
  strips?: Strip[];
  walls?: Wall[];
  rugs?: Piece[];
  pieces: Piece[];
  // Small things that lie on tables.
  food?: Piece[];
  // Things that move.
  life?: Piece[];
  // A plain painted sign, such as BANK.
  signs?: { text: string; x: number; y: number }[];
  // Left to right, then top to bottom. A login keeps its spot for as long as it lives in the place.
  seats: Seat[];
  // Glass walls, drawn in front of the furniture.
  glass?: { x: number; y: number; width: number; height: number }[];
  // Where the exit door stands. The left end of the bottom when nothing is said.
  exit?: Point;
  // Where people walk, as lines of points in picture pixels. Lines that share a point are joined.
  ways: Point[][];
  rhythm: Rhythm;
  passers: Passer[];
  scenes: ((random: () => number) => Scene)[];
  // What visitors carry in: a letter, a pizza.
  callers: string[];
  // Cars and boats that pass now and then.
  traffic?: { y: number; west?: boolean; cars: string[] }[];
  // The middle of the zebra crossing. Cars wait while somebody is on it.
  crossing?: number;
};

export const floor = (tile: string, x: number, y: number, width: number, height: number, soft?: number): Floor =>
  ({ x: x * dot.x, y: y * dot.y, width: width * dot.x, height: height * dot.y, tile, soft });
export const tiles = (tile: string, x: number, y: number, width: number, height: number) => floor('terrain.indoor.floor.' + tile, x, y, width, height);
export const wall = (name: string, base: number, x = 0, width: number = board.width): Wall =>
  ({ x: x * dot.x, width: width * dot.x, base: base * dot.y, wall: name });
/** A glass wall seen from the front, or a thin one seen from above. */
export const glass = (x: number, y: number, width: number, height: number) =>
  ({ x: x * dot.x, y: y * dot.y, width: width * dot.x, height: height * dot.y });
/** A thin wall that runs up and down between two spots. */
export const divider = (x: number, from: number, to: number): Piece[] =>
  Array.from({ length: Math.ceil((to - from) / 23) }, (_, i) => inside('wall.side', x, Math.max(from + 24, to - i * 23)));
/** Roads, paths and water, drawn along a line of points in picture pixels. */
export const run = (material: Material, wide: number, ...points: Point[]) =>
  strip(material, wide * dot.x, points.map(([x, y]): Point => [x * dot.x, y * dot.y]));
/** The same, with soft curves: trails and rivers. */
export const flow = (material: Material, wide: number, ...points: Point[]) =>
  bend(material, wide * dot.x, ...points.map(([x, y]): Point => [x * dot.x, y * dot.y]));
export const patch = (material: Material, ...points: Point[]) =>
  strip(material, 0, points.map(([x, y]): Point => [x * dot.x, y * dot.y]), true, true);
export const round = (material: Material, cx: number, cy: number, rx: number, ry: number) =>
  patch(material, ...Array.from({ length: 48 }, (_, i): Point =>
    [cx + rx * Math.cos((Math.PI * i) / 24), cy + ry * Math.sin((Math.PI * i) / 24)]));
/** The little path that leads from a place's own path to the exit door in the corner. Goes next to that path in `strips`. */
export const gate = (x: number) => [round('path', 28, 446, 17, 6.5), run('path', 9, [28, 446], [x, 446])];
/** A spot, how someone sits there, the way out to where people walk, and what they do. Everything in picture pixels. */
export const sit = (x: number, y: number, pose: Pose, out: Point[], ...acts: Act[]): Seat =>
  ({ ...spot(x, y), pose, out: out.map(([p, q]) => spot(p, q)), acts, trips: [] });
export const trip = (x: number, y: number, steps: Act, then?: Act): Trip => ({ ...spot(x, y), steps, then });
/** Somebody with reasons to get up. */
export const goes = (seat: Seat, ...trips: Trip[]): Seat => ({ ...seat, trips });
/** What a whole place outdoors stands on. */
export const meadowFloor = floor('terrain.grass.default', 0, 0, board.width, board.height, 0.47);
export const stoneFloor = floor('terrain.path.stone', 0, 0, board.width, board.height, 0.4);
export const sandFloor = floor('terrain.town.sand', 0, 0, board.width, board.height, 0.47);
/** Rows of trees behind the first row of spots and below the last one. */
export const grove = (kinds: readonly string[], ys: readonly number[] = [34, 56, 78, 424, 446, 470]): Piece[] =>
  ys.flatMap((y, r) => Array.from({ length: 7 }, (_, i) => put(kinds[(i * 3 + r * 2) % kinds.length]!, i * 38 - 8 + (r % 2) * 19, y + ((i * 5 + r) % 3) * 2)));
