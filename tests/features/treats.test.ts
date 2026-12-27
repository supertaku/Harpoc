import { describe, expect, it, jest } from '@jest/globals';
import { delivery, entrances, following, procession, rounds, routeAcross, stranger } from '../../src/features/pocket/extras';
import { places } from '../../src/features/pocket/maps';
import { board, type Place } from '../../src/features/pocket/maps/board';
import { lasts } from '../../src/features/pocket/maps/direct';
import { long, pixels } from '../../src/features/pocket/maps/ways';
import { templates } from '../../src/features/pocket/model';
import type { Vector2 } from '../../src/contracts/world';
import type { Step } from '../../src/features/pocket/steps';

jest.mock('@shopify/react-native-skia', () => ({}));
jest.mock('../../src/features/pocket/Lighting', () => ({}));
jest.mock('../../src/ui/Canvas', () => ({}));
const { nextTreat } = jest.requireActual<typeof import('../../src/features/pocket/Treats')>('../../src/features/pocket/Treats');

const all = templates.map(({ name }, theme): [string, Place] => [name, places[theme]!]);
const ends = (steps: Step[], from: Vector2) => pixels(steps.filter(({ to }) => to).at(-1)?.to ?? from);
const atDoor = (place: Place, [x, y]: readonly [number, number]) => entrances(place).some(([a, b]) => Math.hypot(a - x, b - y) < 31);

describe('rare treats', () => {
  it('never repeats the last one, and keeps the sky outdoors', () => {
    for (let i = 0; i < 60; i++) {
      expect(nextTreat('parade', false, false)).not.toBe('parade');
      expect(['parade', 'balloons']).toContain(nextTreat(undefined, true, true));
      expect(nextTreat('parade', false, true)).not.toBe('rainbow');
    }
  });
  it.each(all)('has a way for a parade right through %s', (_name, place) => {
    const route = routeAcross(place);
    expect(long(route)).toBeGreaterThan(200);
    const parade = procession(place, 'parade', () => 7);
    expect(parade.map(({ as }) => as)).toEqual(['pip', 7, 7, 7, 7, 7]);
    // One behind the other, all the way.
    const starts = parade.map(({ steps }) => steps[0]!.ms);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    for (const { steps, from } of parade) expect(atDoor(place, ends(steps, from))).toBe(true);
    expect(procession(place, 'balloons', () => 7)).toHaveLength(1);
  });
});

describe('everyone who only comes through', () => {
  it.each(all)('walks into %s and out again', (_name, place) => {
    expect(entrances(place).length).toBeGreaterThan(0);
    place.passers.forEach((_, i) => {
      const { from, steps } = stranger(place, i);
      expect(atDoor(place, pixels(from))).toBe(true);
      const [x, y] = ends(steps, from);
      expect(x <= 0 || x >= board.width || y >= board.height || atDoor(place, [x, y])).toBe(true);
      expect(lasts(steps)).toBeLessThan(90_000);
    });
  });
  it.each(all)('brings a present in %s right up to somebody, and never stands on them', (_name, place) => {
    for (const seat of place.seats.filter(({ trips }) => trips.length)) for (let i = 0; i < 4; i++) {
      const { from, steps, hands } = delivery(place, seat, '🎁');
      expect(atDoor(place, pixels(from))).toBe(true);
      let at = from, passed = 0;
      for (const step of steps) {
        if (passed > hands! - 1) break;
        if (step.to) at = step.to;
        passed += step.ms;
      }
      const [x, y] = pixels(at), [a, b] = pixels(seat), gap = Math.hypot(x - a, y - b);
      expect(gap).toBeGreaterThan(9);
      expect(gap).toBeLessThan(23);
      expect(atDoor(place, ends(steps, from))).toBe(true);
    }
  });
  it.each(all)('sends Pip around %s with the puppy beside him', (_name, place) => {
    for (let i = 0; i < 6; i++) {
      const visit = rounds(place), puppy = following(visit);
      expect(atDoor(place, ends(visit.steps, visit.from))).toBe(true);
      expect(lasts(puppy.steps) - lasts(visit.steps)).toBe(260);
      expect(visit.steps.some(({ look }) => look !== 'walk')).toBe(true);
    }
  });
});
