import type { Friend } from './model';

// Every page of a place has twelve spots, counted in reading order. A login keeps its spot for as long as it
// lives there, so people learn where to look for it.
export const spotsPerPage = 12;
export const mostSpots = 1_200_000;
const pageOf = (seat: number) => Math.floor(seat / spotsPerPage);

/**
 * Makes sure everyone in town has a spot of their own. Whoever has one keeps it. New logins take the first spot
 * without a login, and a free character sitting there gets up for them. Free characters fill what is left, and
 * wait out of sight when a place is full. Deleted logins remember their spot, in case they come back.
 */
export function settle(friends: Friend[]): Friend[] {
  const spots = new Map<Friend, number | undefined>();
  const places = new Map<number, Friend[]>();
  for (const friend of friends) {
    if (friend.deletedAt) continue;
    const list = places.get(friend.space);
    if (list) list.push(friend);
    else places.set(friend.space, [friend]);
  }
  for (const list of places.values()) {
    const taken = new Set<number>();
    const seated: Friend[] = [], waiting: Friend[] = [];
    for (const friend of list) {
      if (friend.empty) continue;
      if (friend.seat === undefined || taken.has(friend.seat)) waiting.push(friend);
      else {
        taken.add(friend.seat);
        seated.push(friend);
      }
    }
    // A page that lost its last login closes up.
    const pages = [...new Set(seated.map(({ seat }) => pageOf(seat!)))].sort((a, b) => a - b);
    const moved = new Map(pages.map((page, i) => [page, i]));
    const now = (seat: number) => {
      const page = pages.length ? moved.get(pageOf(seat)) : pageOf(seat);
      return page === undefined ? undefined : page * spotsPerPage + (seat % spotsPerPage);
    };
    taken.clear();
    for (const friend of seated) {
      const seat = now(friend.seat!)!;
      spots.set(friend, seat);
      taken.add(seat);
    }
    let next = 0;
    const open = () => {
      while (taken.has(next)) next++;
      taken.add(next);
      return next;
    };
    for (const friend of waiting) spots.set(friend, open());
    const room = spotsPerPage * Math.max(1, ...[...taken].map((seat) => pageOf(seat) + 1));
    const idle: Friend[] = [];
    for (const friend of list) {
      if (!friend.empty) continue;
      const seat = friend.seat === undefined ? undefined : now(friend.seat);
      if (seat === undefined || seat >= room || taken.has(seat)) idle.push(friend);
      else {
        taken.add(seat);
        spots.set(friend, seat);
      }
    }
    next = 0;
    for (const friend of idle) spots.set(friend, taken.size < room ? open() : undefined);
  }
  if (friends.every((friend) => !spots.has(friend) || spots.get(friend) === friend.seat)) return friends;
  return friends.map((friend) => (spots.has(friend) ? at(friend, spots.get(friend)) : friend));
}

/** The same character at another spot, or at none. */
export function at(friend: Friend, seat: number | undefined): Friend {
  if (friend.seat === seat) return friend;
  const { seat: _, ...rest } = friend;
  return seat === undefined ? rest : { ...rest, seat };
}

/** Moves someone to another spot in the same place. Whoever is there takes theirs. */
export function swap(friends: Friend[], id: number, seat: number) {
  const friend = friends.find((item) => item.id === id && !item.deletedAt);
  if (friend?.seat === undefined || !Number.isSafeInteger(seat) || seat < 0 || seat >= mostSpots) return;
  const other = friends.find((item) => item !== friend && !item.deletedAt && item.space === friend.space && item.seat === seat);
  return friends.map((item) => (item === friend ? at(item, seat) : item === other ? at(item, friend.seat) : item));
}

/** Free characters who can be seen in a place, the first spot first. A login that moves in takes the spot of one of them. */
export const freeIn = (friends: Friend[], room: number) =>
  friends.filter(({ space, empty, seat, deletedAt }) => space === room && empty && seat !== undefined && !deletedAt).sort((a, b) => a.seat! - b.seat!);

/** Who sits on each page of a place. Free characters without a spot are left out. */
export function pagesOf(list: Friend[]) {
  const pages: Friend[][] = [[]];
  for (const friend of [...list].sort((a, b) => (a.seat ?? 0) - (b.seat ?? 0))) {
    if (friend.seat === undefined) continue;
    const page = pageOf(friend.seat);
    while (pages.length <= page) pages.push([]);
    pages[page]!.push(friend);
  }
  return pages;
}

export const locate = (friend: Friend) => ({ room: friend.space, page: pageOf(friend.seat ?? 0) });

/** Spots nobody sits at yet. */
export function openSpots(list: Friend[]) {
  const pages = pagesOf(list);
  return pages.length * spotsPerPage - pages.reduce((sum, page) => sum + page.length, 0);
}
