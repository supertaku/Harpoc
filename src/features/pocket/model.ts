import type { Direction } from '../../contracts/world';
import type { Appearance } from '../../contracts/appearance';

export function neighbor(room: number, direction: Direction, count: number) {
  if (count <= 1) return 0;
  const column = room % 3;
  const row = Math.floor(room / 3);
  const rows = Math.ceil((count - column) / 3);
  const cols = Math.min(3, count - row * 3);
  if (direction === 'north' || direction === 'south') {
    return column + 3 * ((row + rows + (direction === 'north' ? -1 : 1)) % rows);
  }
  // A single extra room links into the last full row instead of looping to itself.
  const cycle = Array.from({ length: cols }, (_, i) => row * 3 + i);
  if (count % 3 === 1 && room >= count - 4) {
    cycle.splice(0, cycle.length, count - 4, count - 3, count - 2, count - 1);
  }
  return cycle[(cycle.indexOf(room) + cycle.length + (direction === 'east' ? 1 : -1)) % cycle.length]!;
}

export function heading(x: number, y: number): Direction {
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'east' : 'west') : y > 0 ? 'south' : 'north';
}

export const templates = [
  { name: 'Meadow', mark: '🌼', tint: '#FFE38B' },
  { name: 'Downtown', mark: '🏙️', tint: '#BEE0FF' },
  { name: 'Orbit station', mark: '🛸', tint: '#D9CCFF' },
  { name: 'Picnic park', mark: '🌳', tint: '#B2F0AE' },
  { name: 'Hoops', mark: '🏀', tint: '#FFC39D' },
  { name: 'Sunset pier', mark: '🏝️', tint: '#9BECE7' },
  { name: 'Market day', mark: '🍋', tint: '#FFDAA1' },
  { name: 'Pine camp', mark: '⛺', tint: '#B9DEC7' },
  { name: 'Library', mark: '📚', tint: '#E9D1AE' },
  { name: 'Café', mark: '🍽️', tint: '#FFCEE0' },
  { name: 'Mushroom wood', mark: '🍄', tint: '#E9CCFF' },
  { name: 'Rescue bay', mark: '🚒', tint: '#FFBEA8' },
  { name: 'Moonlit sanctuary', mark: '🔐', tint: '#C6B7EC' },
  { name: 'Office', mark: '💼', tint: '#D0DFED' },
  { name: 'Cozy home', mark: '🏠', tint: '#F2D6A8' },
  { name: 'Music studio', mark: '🎹', tint: '#DBCBF2' },
  { name: 'Museum', mark: '🏛️', tint: '#EDDAA9' },
];

export type Space = { name: string; theme: number };
export const spaces: Space[] = [
  { name: 'Home', theme: 14 },
];

export const markers = [
  { label: 'Heart', symbol: '♥', tint: '#FFA8AB' },
  { label: 'Diamond', symbol: '◆', tint: '#87D7FF' },
  { label: 'Star', symbol: '★', tint: '#FFE082' },
  { label: 'Club', symbol: '♣', tint: '#94E7CA' },
  { label: 'Triangle', symbol: '▲', tint: '#D2BCFF' },
] as const;
// Looks are drawn from a character's number plus the art list. Numbers from here up use the
// bigger wardrobe; earlier characters keep the exact face and clothes they always had.
export const wardrobe = 2_000_000;
export const newLook = () => wardrobe + Math.floor(Math.random() * 1_000_000);

export type Friend = {
  id: number;
  name: string;
  identity: string;
  space: number;
  sprite: number;
  badge: string;
  head?: string;
  marker?: number;
  look?: Appearance;
  // Public identity only. The note body stays in the session.
  note?: boolean;
  // An unassigned character carries neither a login nor a note.
  empty?: boolean;
  originRoom?: number;
  originSprite?: number;
  // Waiting in Recently deleted since this time.
  deletedAt?: number;
};

/** `places` gives the websites and apps a login is used in, so those words find it too. */
export function search(all: Friend[], rooms: Space[], query: string, places: (id: number) => string[] = () => []) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return all.filter((friend) => {
    const haystack = [friend.identity, friend.name, rooms[friend.space]?.name, ...places(friend.id)]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function members(all: Friend[], index: number) {
  return all.filter((item) => item.space === index);
}

// Logins and notes on one page. Free characters keep them company without taking their room.
export const capacity = 6;
export const freeCapacity = 15;
/** Who stands on each page of a place: logins in order, free characters shared out evenly. */
export function pagesOf(list: Friend[]) {
  const kept = list.filter((item) => !item.empty), free = list.filter((item) => item.empty);
  const count = Math.max(1, Math.ceil(kept.length / capacity), Math.ceil(free.length / freeCapacity));
  return Array.from({ length: count }, (_, page) => [
    ...kept.slice(page * capacity, (page + 1) * capacity), ...free.filter((_, i) => i % count === page),
  ]);
}
export function locate(all: Friend[], friend: Friend) {
  const room = friend.space;
  return { room, page: pagesOf(members(all, room)).findIndex((page) => page.some(({ id }) => id === friend.id)) };
}

/** A second Meadow is called Meadow 2. */
export function freshName(name: string, taken: (name: string) => boolean) {
  for (let i = 1; ; i++) {
    const next = i === 1 ? name : `${name} ${i}`;
    if (!taken(next)) return next;
  }
}
