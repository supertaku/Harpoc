import { describe, expect, it } from '@jest/globals';
import type { Friend } from '../../src/features/pocket/model';
import { pairsOf, spotOf } from '../../src/features/pocket/neighbours';
import { places } from '../../src/features/pocket/maps';
import { pixels } from '../../src/features/pocket/maps/ways';
import { locate, openSpots, pagesOf, settle, spotsPerPage, swap } from '../../src/features/pocket/seating';

const person = (id: number, more: Partial<Friend> = {}) => ({ id, name: 'n', identity: '', badge: '', space: 0, sprite: 1, ...more }) as Friend;
const free = (count: number, from = 500) => Array.from({ length: count }, (_, i) => person(from + i, { empty: true }));
const seats = (friends: Friend[]) => Object.fromEntries(friends.map(({ id, seat }) => [id, seat]));

describe('A spot of their own', () => {
  it('keeps everyone where they are when somebody new moves in', () => {
    const before = settle([person(1), person(2), person(3)]);
    expect(seats(before)).toEqual({ 1: 0, 2: 1, 3: 2 });
    const moved = swap(before, 1, 7)!;
    const after = settle([...moved, person(4)]);
    expect(seats(after)).toEqual({ 1: 7, 2: 1, 3: 2, 4: 0 });
    // Nothing to do is nothing changed.
    expect(settle(after)).toBe(after);
  });
  it('lets a login take over from a free character, and never the other way round', () => {
    const town = settle(free(12));
    expect(new Set(town.map(({ seat }) => seat)).size).toBe(12);
    const next = settle([...town, person(1)]);
    expect(next.find(({ id }) => id === 1)!.seat).toBe(0);
    // The one who got up waits out of sight, and comes back when there is room.
    expect(next.filter(({ seat }) => seat === undefined)).toHaveLength(1);
    expect(pagesOf(next).map((page) => page.length)).toEqual([12]);
    expect(settle(next.filter(({ id }) => id !== 1)).every(({ seat }) => seat !== undefined)).toBe(true);
  });
  it('opens a page after twelve logins and closes it again', () => {
    const many = settle(Array.from({ length: 13 }, (_, i) => person(i)));
    expect(pagesOf(many).map((page) => page.length)).toEqual([12, 1]);
    expect(locate(many[12]!)).toEqual({ room: 0, page: 1 });
    expect(openSpots(many)).toBe(11);
    const fewer = settle(many.filter(({ id }) => id !== 12));
    expect(pagesOf(fewer)).toHaveLength(1);
    // The first page empties, so the second one moves up.
    expect(settle(many.filter(({ id }) => id === 12))[0]!.seat).toBe(0);
    expect(pagesOf([])).toEqual([[]]);
  });
  it('swaps two people, and refuses a spot that does not exist', () => {
    const two = settle([person(1), person(2)]);
    expect(seats(swap(two, 1, 1)!)).toEqual({ 1: 1, 2: 0 });
    for (const seat of [-1, 1.5, NaN, 1e9]) expect(swap(two, 1, seat)).toBeUndefined();
    expect(swap(two, 9, 0)).toBeUndefined();
  });
  it('gives every place its own spots and leaves deleted logins alone', () => {
    const all = settle([person(1), person(2, { space: 1 }), person(3, { seat: 4, deletedAt: 5 })]);
    expect(seats(all)).toEqual({ 1: 0, 2: 0, 3: 4 });
    expect(spotOf({ seat: spotsPerPage + 3 })).toBe(3);
  });
});

describe('Neighbours', () => {
  it('have a clear place to meet, or wave across', () => {
    for (const place of places) {
      const pairs = pairsOf(place);
      // In a band or a museum nearly everyone stays where they are, and talks across.
      expect(pairs.length).toBeGreaterThanOrEqual(5);
      expect(pairs.filter(({ talk }) => talk).length).toBeGreaterThanOrEqual(4);
      for (const { a, b, at } of pairs) {
        expect(a).toBeLessThan(b);
        if (!at) continue;
        const [p, q] = at.map(pixels) as [[number, number], [number, number]];
        expect(p[0]).not.toBe(q[0]);
        place.seats.forEach((seat, i) => {
          if (i === a || i === b) return;
          const [x, y] = pixels(seat);
          for (const [u, v] of [p, q]) expect(Math.hypot(u - x, v - y)).toBeGreaterThan(16);
        });
      }
      expect(pairsOf(place)).toBe(pairs);
    }
  });
});
