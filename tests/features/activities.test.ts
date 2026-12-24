import { readFileSync } from 'node:fs';
import { describe, expect, it } from '@jest/globals';
import {
  busiest, choose, company, habit, seatKey, seesawFrame, seesawLift, spots, type Seats,
} from '../../src/features/pocket/activities';
import { duetLength, duets, feelings, nextDuet } from '../../src/features/pocket/duets';
import { gestureOf, gestures } from '../../src/features/pocket/gestures';
import { findPath } from '../../src/engine/pathfinding/navigationGrid';
import { freeCapacity, locate, pagesOf, templates, type Friend } from '../../src/features/pocket/model';
import { freeStarts, nearestCell, routeTo, walkingMap } from '../../src/features/pocket/routes';

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const places = Object.entries(spots).map(([theme, list]) => [Number(theme), list!] as const);

describe('Things to do', () => {
  it.each(places)('lets everyone reach every seat in place %i, and get back', (theme, list) => {
    const map = walkingMap(theme);
    const middle = nearestCell(map, { x: 0.5, y: 0.53 });
    expect(new Set(list.map((spot) => spot.id)).size).toBe(list.length);
    for (const spot of list) {
      for (const seat of spot.seats) {
        const point = { x: seat.x / 100, y: seat.y / 100 };
        const cell = nearestCell(map, point);
        expect([spot.id, findPath(map.grid, middle, cell)?.length ?? 0]).not.toEqual([spot.id, 0]);
        const end = routeTo(map, cell, middle)?.at(-1);
        expect(end?.x).toBeCloseTo(middle.x);
        expect(end?.y).toBeCloseTo(middle.y);
        // Close enough for one hop into the seat.
        expect([spot.id, Math.hypot(cell.x - point.x, (cell.y - point.y) * 1.8) < 0.075]).toEqual([spot.id, true]);
      }
    }
  });
  it.each(places)('ends every activity in place %i in good time and near its seat', (theme, list) => {
    const map = walkingMap(theme);
    for (const spot of list) for (const seat of spot.seats) for (let seed = 1; seed < 9; seed++) {
      const steps = seat.steps(dice(seed * 991));
      const length = steps.reduce((sum, { ms }) => sum + ms, 0);
      expect(length).toBeGreaterThan(3000);
      expect(length).toBeLessThan(32000);
      const last = steps.filter((step) => step.to).at(-1)?.to ?? seat;
      const cell = nearestCell(map, { x: last.x / 100, y: last.y / 100 });
      expect(Math.hypot(cell.x - last.x / 100, (cell.y - last.y / 100) * 1.8)).toBeLessThan(0.075);
    }
  });
  it('never gives one seat to two characters, and keeps the place from getting too busy', () => {
    for (const [theme, list] of places) {
      const taken: Seats = new Map();
      const random = dice(77);
      for (let id = 0; id < 400; id++) {
        const found = choose(theme, taken, { x: 0.5, y: 0.5 }, false, company(theme), random);
        if (!found) continue;
        expect(taken.has(found.key)).toBe(false);
        taken.set(found.key, { id, aboard: true });
      }
      expect(taken.size).toBe(busiest(company(theme)));
      expect([...taken.keys()].every((key) => list.some((spot) => spot.seats.some((_, i) => seatKey(spot, i) === key)))).toBe(true);
    }
  });
  it('chooses only calm things in Quiet Hours', () => {
    const random = dice(5);
    for (const [theme] of places) for (let i = 0; i < 200; i++) {
      const found = choose(theme, new Map(), { x: 0.5, y: 0.5 }, true, company(theme), random);
      if (found) expect(found.spot.quiet).toBe(true);
    }
    for (let i = 0; i < 200; i++) expect(habit(true, random)?.move).toBeUndefined();
  });
  it('brings a new place enough free characters to fill every seat, spread out where they can walk', () => {
    templates.forEach((_, theme) => {
      const seats = (spots[theme] ?? []).flatMap((spot) => spot.seats).length;
      expect(company(theme)).toBeGreaterThanOrEqual(Math.max(8, seats));
      expect(company(theme)).toBeLessThanOrEqual(freeCapacity);
      const map = walkingMap(theme);
      const middle = nearestCell(map, { x: 0.5, y: 0.53 });
      const starts = freeStarts(map, freeCapacity);
      expect([theme, new Set(starts.map(({ x, y }) => x + '/' + y)).size]).toEqual([theme, freeCapacity]);
      for (const start of starts) expect([theme, !!routeTo(map, start, middle)]).toEqual([theme, true]);
    });
  });
  it('shows every activity in use over time with the free characters of a new place', () => {
    for (const [theme, list] of places) {
      const map = walkingMap(theme);
      const starts = freeStarts(map, company(theme));
      const seen = new Set<string>();
      const random = dice(12);
      for (let round = 0; round < 40; round++) {
        const taken: Seats = new Map();
        for (let id = 0; id < company(theme); id++) {
          const found = choose(theme, taken, starts[id]!, false, company(theme), random);
          if (found) { taken.set(found.key, { id, aboard: true }); seen.add(found.spot.id); }
        }
      }
      expect([...seen].sort()).toEqual(list.map(({ id }) => id).sort());
    }
  });
  it('never lets free characters push a login to another page', () => {
    const person = (id: number, empty: boolean) => ({ id, name: 'n', identity: '', badge: '', space: 0, sprite: 1, empty }) as Friend;
    const all = [...Array.from({ length: 15 }, (_, i) => person(i, true)), ...Array.from({ length: 7 }, (_, i) => person(20 + i, false))];
    const pages = pagesOf(all);
    expect(pages.map((page) => page.filter(({ empty }) => !empty).map(({ id }) => id))).toEqual([[20, 21, 22, 23, 24, 25], [26]]);
    expect(pages.map((page) => page.filter(({ empty }) => empty).length)).toEqual([8, 7]);
    for (const friend of all) expect(pages[locate(all, friend).page]).toContain(friend);
    expect(pagesOf([])).toEqual([[]]);
  });
  it('rocks the seesaw only for two, and never leaves it in the air', () => {
    const taken: Seats = new Map();
    expect(seesawFrame(taken)).toBe(0);
    taken.set('seesaw/0', { id: 1, aboard: true });
    // The side with somebody on it goes down.
    expect(seesawLift[seesawFrame(taken)]).toBeLessThan(0);
    taken.set('seesaw/1', { id: 2, aboard: false });
    expect(seesawLift[seesawFrame(taken)]).toBeLessThan(0);
    taken.set('seesaw/1', { id: 2, aboard: true });
    expect(new Set(Array.from({ length: 8 }, (_, i) => seesawFrame(taken, i * 125))).size).toBe(8);
  });
});

describe('Wordless moments', () => {
  it('has both friends finish together, without a single word', () => {
    expect(duets.length).toBeGreaterThanOrEqual(6);
    for (const duet of duets) {
      const [a, b] = [duet.a, duet.b].map((beats) => beats.reduce((sum, { ms }) => sum + ms, 0));
      expect([duet.name, a]).toEqual([duet.name, b]);
      expect(duetLength(duet)).toBeLessThan(8000);
      for (const { feeling, move } of [...duet.a, ...duet.b]) {
        if (feeling && !(feeling in feelings)) expect(feeling).not.toMatch(/[a-z0-9]/i);
        if (move) expect(gestures[move]).toBeDefined();
      }
    }
  });
  it('never plays the same one twice in a row and stays calm in Quiet Hours', () => {
    const random = dice(31);
    let last = -1;
    for (let i = 0; i < 300; i++) {
      const next = nextDuet(last, i > 150, random);
      expect(next).not.toBe(last);
      if (i > 150) expect(duets[next]!.quiet).toBe(true);
      last = next;
    }
  });
  it('gives every gesture a value for each moment', () => {
    for (const name of Object.keys(gestures) as (keyof typeof gestures)[]) {
      const { at, x, y, turn, wide, tall } = gestureOf(name);
      expect(at[0]).toBe(0);
      expect(at.at(-1)).toBe(1);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      for (const list of [x, y, turn, wide, tall]) if (list) expect(list).toHaveLength(at.length);
    }
  });
  it('knows nothing about logins', () => {
    for (const file of ['activities', 'duets', 'gestures', 'beats', 'useRoam', 'Taken', 'steps', 'maps/park', 'maps/home', 'maps/partitions', 'maps/cafe', 'maps/library', 'maps/office', 'maps/studio', 'maps/museum'])
      for (const extension of ['ts']) {
        const code = readFileSync(`src/features/pocket/${file}.${extension}`, 'utf8');
        expect(code).not.toMatch(/\b(identity|secret|password|username|badge|DemoSession|friend\.)/i);
      }
  });
});
