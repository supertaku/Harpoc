import { readFileSync } from 'node:fs';
import { describe, expect, it } from '@jest/globals';
import { duetLength, duets, feelings, nextDuet } from '../../src/features/pocket/duets';
import { gestureOf, gestures } from '../../src/features/pocket/gestures';
import { places } from '../../src/features/pocket/maps';
import { board, clear, dot, type Place } from '../../src/features/pocket/maps/board';
import { lasts } from '../../src/features/pocket/maps/direct';
import { long, pixels, wayHome, wayTo } from '../../src/features/pocket/maps/ways';
import { heading, templates } from '../../src/features/pocket/model';
import { spotsPerPage } from '../../src/features/pocket/seating';
import { facing, type Step } from '../../src/features/pocket/steps';

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const all = templates.map(({ name }, theme): [string, Place] => [name, places[theme]!]);
const far = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]) => Math.hypot(a - c, b - d);
/** Everything anybody can do at their spot, on a trip and in a scene. */
const everyStep = (place: Place, random = dice(5)): Step[] => [
  ...place.seats.flatMap(({ acts, trips }) => [...acts.flatMap((act) => act(random)), ...trips.flatMap(({ steps, then }) => [...steps(random), ...(then?.(random) ?? [])])]),
  ...place.scenes.flatMap((scene) => Object.values(scene(random).cast).flat()),
  ...place.passers.flatMap(({ stops = {} }) => Object.values(stops).flatMap((act) => act(random))),
];

describe('Twelve spots in every place', () => {
  it.each(all)('keeps every icon in %s in sight', (_name, place) => {
    expect(place.seats).toHaveLength(spotsPerPage);
    const feet = place.seats.map(pixels);
    feet.forEach(([x, y], i) => {
      expect([i, x >= 19 && x <= board.width - 11 && y - 52 >= clear.top - 1 && y <= clear.bottom]).toEqual([i, true]);
      feet.forEach(([a, b], j) => {
        if (i === j) return;
        const aside = Math.abs(a - x);
        // Never over somebody else, over another icon, or over the name of whoever sits further back.
        expect([i, j, aside < 18 && y - 52 < b && y - 34 > b - 30]).toEqual([i, j, false]);
        expect([i, j, aside < 19 && Math.abs(b - y) < 19]).toEqual([i, j, false]);
        expect([i, j, aside < 24 && y - 52 < b + 8 && y - 34 > b]).toEqual([i, j, false]);
      });
    });
  });
  it.each(all)('lets everyone in %s reach what they get up for, and find the way back', (_name, place) => {
    for (const seat of place.seats) for (const trip of seat.trips) {
      const way = wayTo(place.ways, seat, trip);
      expect(far(way[0]!, pixels(seat))).toBeLessThan(1);
      expect(far(way.at(-1)!, pixels(trip))).toBeLessThan(1);
      expect(way.every(([x, y]) => x > 0 && x < board.width && y > 40 && y < 420)).toBe(true);
      // Along the paths, not all around the place.
      expect(long(way)).toBeLessThan(620);
      const back = wayHome(place.ways, seat, trip)!;
      expect(far(back.at(-1)!, pixels(seat))).toBeLessThan(1);
    }
    expect(wayHome(place.ways, place.seats[0]!, place.seats[0]!)).toBeUndefined();
  });
  it.each(all)('gives everyone in %s something to do that ends in good time', (_name, place) => {
    for (const seat of place.seats) {
      // Whoever sleeps, sleeps.
      expect(seat.acts.length).toBeGreaterThan(seat.pose.look === 'sleep' ? 0 : 1);
      for (const act of seat.acts) for (let seed = 1; seed < 6; seed++) {
        const length = lasts(act(dice(seed * 991)));
        expect(length).toBeGreaterThan(2500);
        expect(length).toBeLessThan(40_000);
      }
    }
    const { stay, pace, up, strangers } = place.rhythm;
    expect(stay[0] < stay[1] && strangers[0] < strangers[1] && pace > 15 && pace < 60).toBe(true);
    // Most spots are never empty.
    expect(up).toBeLessThanOrEqual(4);
  });
  it.each(all)('sends everyone in %s back to their own spot after a scene', (_name, place) => {
    expect(place.scenes.length).toBeGreaterThanOrEqual(3);
    for (const scene of place.scenes) for (let seed = 1; seed < 6; seed++) {
      const { name, cast, things = [], dim, glow } = scene(dice(seed * 733));
      expect(Object.keys(cast).length).toBeGreaterThan(1);
      for (const [index, steps] of Object.entries(cast)) {
        const seat = place.seats[Number(index)]!, last = steps.filter(({ to }) => to).at(-1)?.to ?? seat;
        expect([name, index, far(pixels(last), pixels(seat)) < 2]).toEqual([name, index, true]);
        expect(lasts(steps)).toBeLessThan(50_000);
      }
      for (const { at, emoji, picture } of things) {
        expect(at.length).toBeGreaterThan(1);
        expect(!!emoji !== !!picture).toBe(true);
        at.slice(1).forEach(([ms], i) => expect(ms).toBeGreaterThanOrEqual(at[i]![0]));
      }
      if (dim) expect(dim[0] < dim[1] && dim[2] > 0 && dim[2] < 0.8).toBe(true);
      if (glow) expect(dim).toBeDefined();
    }
  });
  it.each(all)('lets everyone in %s look where they are going, on every screen', (_name, place) => {
    for (const [width, height] of [[320, 568], [411, 891], [360, 800]] as const) for (const scene of place.scenes) {
      for (const [index, steps] of Object.entries(scene(dice(9)).cast)) {
        let at = { x: place.seats[Number(index)]!.x, y: place.seats[Number(index)]!.y };
        for (const step of steps) {
          if (step.look === 'walk') expect(step.to).toBeDefined();
          if (step.look === 'walk' && step.to) {
            const x = ((step.to.x - at.x) * width) / 100, y = ((step.to.y - at.y) * height) / 100;
            if (Math.hypot(x, y) >= 2) expect(facing(step, at, width, height)).toBe(heading(x, y));
          }
          if (step.to) at = step.to;
        }
      }
    }
  });
  it.each(all)('says nothing in words in %s', (_name, place) => {
    for (const { ms, feeling, carry, move } of everyStep(place)) {
      expect(ms).toBeGreaterThan(0);
      // Counting down from 3️⃣ is a picture too.
      if (feeling && !(feeling in feelings)) expect(feeling.replace(/\d\uFE0F\u20E3/g, '')).not.toMatch(/[a-z0-9]/i);
      if (carry) expect(carry).not.toMatch(/[a-z0-9]/i);
      if (move) expect(gestures[move]).toBeDefined();
    }
  });
  it('gives every place a plan of its own', () => {
    const plans = places.map(({ seats }) => seats.map(pixels));
    plans.forEach((plan, i) => plans.forEach((other, j) => {
      if (j <= i) return;
      expect([i, j, plan.filter((p) => other.some((q) => far(p, q) < 6)).length < 5]).toEqual([i, j, true]);
    }));
    // Never a grid: people aren't lined up in three columns or four rows anywhere.
    for (const plan of plans) {
      expect(new Set(plan.map(([x]) => Math.round(x / 6))).size).toBeGreaterThan(5);
      expect(new Set(plan.map(([, y]) => Math.round(y / 6))).size).toBeGreaterThan(5);
    }
  });
  it('leaves floating, swinging and hopping sideways alone', () => {
    const to = { x: 50, y: 40 };
    expect(facing({ ms: 1, look: 'stand', face: 'south', to }, { x: 50, y: 50 }, 400, 800)).toBe('south');
    expect(facing({ ms: 1, look: 'walk', face: 'east', to }, to, 400, 800)).toBe('east');
    expect(dot.x).toBeCloseTo(100 / 216);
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
    const maps = 'acts board cafe camp direct downtown home hoops index library market meadow museum mushrooms office orbit park pier rescue sanctuary studio ways';
    for (const file of ['duets', 'gestures', 'beats', 'player', 'useSpot', 'extras', 'Taken', 'steps', ...maps.split(' ').map((name) => 'maps/' + name)]) {
      const code = readFileSync(`src/features/pocket/${file}.ts`, 'utf8').replace(/\/\*\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      expect([file, /\b(identity|secret|password|username|badge|DemoSession|friend\.)/i.test(code)]).toEqual([file, false]);
    }
  });
});
