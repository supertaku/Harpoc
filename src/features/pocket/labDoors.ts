import { board } from './maps/board';
import { labExit, mostPortals, portalSpots, type Portal } from './maps/lab';
import { isArrivals, lookOf, roomToBuild, type Friend, type Space } from './model';
import { freeIn } from './seating';
import type { Vector2 } from '../../contracts/world';
import { lab } from './maps/lab';

/** A door in the lab. Without a room it is the one that builds a new place. */
export type LabDoor = Portal & { room?: number; theme?: number; name: string; mark: string; tint: string; free: number };
export type Aim = { door: number } | 'exit' | undefined;

/** One door for each place, in the order of the town, and one more while there is room to build. */
export function labDoors(rooms: readonly Space[], friends: Friend[]): LabDoor[] {
  const doors = rooms.flatMap(({ name, theme }, room) => {
    if (isArrivals(name)) return [];
    const { mark, tint } = lookOf(theme);
    return [{ room, theme, name, mark, tint, free: freeIn(friends, room).length }];
  }).slice(0, mostPortals);
  const all: Omit<LabDoor, 'x' | 'y'>[] = [...doors, ...(roomToBuild(rooms) ? [{ name: 'New place', mark: '✨', tint: '#CFF3FF', free: 12 }] : [])];
  return portalSpots(all.length).map((spot, i) => ({ ...spot, ...all[i]! }));
}

/** How wide the sign over a door can be without touching the next one. */
export const doorGap = (doors: readonly LabDoor[]) => (doors.length > 1 ? doors[1]!.x - doors[0]!.x - 1 : 57);

/** What is under a finger, in fractions of the lab. Generous, because a finger covers a whole door. */
export function aimAt(doors: readonly LabDoor[], p: Vector2): Aim {
  const x = p.x * lab.width, y = p.y * lab.height;
  if (Math.abs(x - labExit[0]) < 25 && y > labExit[1] - 62) return 'exit';
  const near = doors.map((door, i) => ({ i, far: Math.abs(door.x - x), y: y - door.y })).filter(({ far, y }) => far < 26 && y > -72 && y < 20);
  return near.length ? { door: near.reduce((a, b) => (b.far < a.far ? b : a)).i } : undefined;
}
export const sameAim = (a: Aim, b: Aim) => a === b || (typeof a === 'object' && typeof b === 'object' && a.door === b.door);
export const freeText = (free: number) => (free ? `${free} free` : 'Full');
/** The upper middle of a place, where it is easiest to recognise. */
export const glimpse = (width: number, height: number, across = 0.62) => {
  const w = board.width * across, h = (w * height) / width;
  return { x: (board.width - w) / 2, y: Math.max(0, Math.min(board.height - h, board.height * 0.36 - h / 2)), width: w, height: h };
};
