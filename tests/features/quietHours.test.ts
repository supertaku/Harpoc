import { describe, it, expect } from '@jest/globals';
import {
  activeAt,
  readPlan,
  toggleNow,
  shiftTime,
  clockText,
  defaultPlan,
} from '../../src/features/pocket/quiet';
import { giveSpace, restEnd, type Stroller } from '../../src/features/pocket/courtesy';
import { sample, markers, spaces, search, templates } from '../../src/features/pocket/model';
import { socialParties, socialPartyAt, type SocialParty } from '../../src/features/pocket/social';
import { pedestrianLanes } from '../../src/features/pocket/locals';
import { walkingMap } from '../../src/features/pocket/routes';
import { propsFor } from '../../src/features/pocket/scenery';

const at = (hour: number, minute = 0, day = 12) => new Date(2026, 11, day, hour, minute);
const schedule = { ...defaultPlan, scheduled: true };
describe('Quiet Hours', () => {
  it('can be toggled without a schedule and restored without storing session data', () => {
    const next = toggleNow(defaultPlan, at(7));
    expect(activeAt(readPlan(JSON.stringify(next)), at(22, 0, 13))).toBe(true);
    for (const raw of [
      'broken',
      'null',
      '{}',
      JSON.stringify({ ...next, end: next.start }),
      JSON.stringify({ ...next, start: 1440 }),
    ])
      expect(readPlan(raw)).toEqual(defaultPlan);
  });
  it('uses local time and exact start and end minutes, including overnight', () => {
    expect([at(21, 59), at(22), at(0), at(6, 59), at(7)].map((t) => activeAt(schedule, t))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
    const day = { ...schedule, start: 8 * 60 + 15, end: 17 * 60 + 45 };
    expect([at(8, 14), at(8, 15), at(17, 44), at(17, 45), at(23)].map((t) => activeAt(day, t))).toEqual([
      false,
      true,
      true,
      false,
      false,
    ]);
    expect(clockText(435)).toBe('07:15');
    expect(shiftTime({ ...schedule, start: 0 }, 'start', -15).start).toBe(1425);
    expect(shiftTime({ ...schedule, start: 405 }, 'start', 15).start).toBe(435);
  });
  it('a manual change expires at the next schedule boundary or can be undone', () => {
    const off = toggleNow(schedule, at(23));
    expect(off.until).toBe(at(7, 0, 13).getTime());
    expect(activeAt(off, at(3, 0, 13))).toBe(false);
    expect(activeAt(off, at(22, 0, 13))).toBe(true);
    expect(activeAt(toggleNow(off, at(3, 0, 13)), at(3, 0, 13))).toBe(true);
    const on = toggleNow(schedule, at(11));
    expect(on.until).toBe(at(22).getTime());
    expect(activeAt(on, at(21))).toBe(true);
    expect(activeAt(on, at(7, 0, 13))).toBe(false);
  });
  it('separates matching badges with optional symbols independent of private data', () => {
    const gmail = search(sample, spaces, 'Gmail');
    expect(gmail).toHaveLength(2);
    expect(new Set(gmail.map((f) => markers[f.marker!]!.symbol)).size).toBe(2);
    expect(sample.some((f) => f.marker === undefined)).toBe(true);
  });
});

describe('Crowd space', () => {
  it('walks away from an occupied badge instead of jumping or clipping through it', () => {
    const party: SocialParty = {
      kind: 'solo',
      seed: 0,
      theme: 0,
      lane: { a: { x: 0.1, y: 0.4 }, b: { x: 0.25, y: 0.4 }, look: { sprite: 45 } },
      members: [{ sprite: 45, smaller: false }],
    };
    const fixed = socialPartyAt(party, 0, 1000, 2000, 60, new Set());
    const prior = new Map<number, Stroller>([[45, fixed[0]!]]);
    for (let tick = 0; tick < 20; tick++) {
      const next = giveSpace(
        party,
        fixed,
        prior,
        [{ x: 0.1, y: 0.43 }],
        1000,
        2000,
        60,
        tick,
        false,
        0,
        false,
        false,
      )[0]!;
      expect(Math.abs(next.x - prior.get(45)!.x)).toBeLessThan(0.0061);
      expect(next.y).toBe(0.4);
      prior.set(45, next);
    }
    expect(prior.get(45)!.x).toBeGreaterThan(0.14);
    expect(prior.get(45)!.yielding).toBe(false);
  });
  it('keeps resting groups on their lanes in every district and preserves each visitor identity', () => {
    for (let theme = 0; theme < templates.length; theme++) {
      const map = walkingMap(theme);
      const places = propsFor(theme);
      const parties = socialParties(pedestrianLanes(map, theme), theme);
      let seated = 0;
      for (const party of parties) {
        const people = socialPartyAt(party, 88, 1170, 2340, 60, new Set());
        const group = giveSpace(
          party,
          people,
          new Map(),
          [],
          1170,
          2340,
          60,
          88,
          true,
          restEnd(party, places),
          false,
          true,
        );
        expect(group.map((p) => p.look.sprite)).toEqual(people.map((p) => p.look.sprite));
        for (const person of group) {
          if (person.seated) seated++;
          const cell =
            Math.floor(person.y * map.grid.rows) * map.grid.columns + Math.floor(person.x * map.grid.columns);
          expect(map.grid.blocked[cell]).toBe(false);
          expect(person.hop || person.tilt || person.speech).toBeUndefined();
        }
      }
      expect(seated).toBeGreaterThan(0);
    }
  });
});
