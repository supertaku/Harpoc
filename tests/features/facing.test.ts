import { describe, expect, it } from '@jest/globals';
import { habit, spots } from '../../src/features/pocket/activities';
import { footprints } from '../../src/features/pocket/geography';
import { animalLanes, pedestrianLanes } from '../../src/features/pocket/locals';
import { heading } from '../../src/features/pocket/model';
import { walkingMap } from '../../src/features/pocket/routes';
import { facing } from '../../src/features/pocket/steps';

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const places = Object.entries(spots).map(([theme, list]) => [Number(theme), list!] as const);
const screens = [[320, 568], [411, 891], [360, 800], [800, 1280]] as const;

describe('Which way everyone faces', () => {
  it.each(places)('walks forwards in place %i on every screen', (theme, list) => {
    const [wide, tall] = footprints[theme]!;
    for (const [w, h] of screens) for (const spot of list) spot.seats.forEach((seat, i) => {
      const random = dice(7 + i);
      for (let round = 0; round < 12; round++) {
        let at = { x: seat.x, y: seat.y };
        for (const step of seat.steps(random)) {
          const width = w * wide!, height = h * tall!;
          // Sitting has only side pictures, so a seat never asks for another one.
          if (step.look === 'sit') expect([spot.id, step.face]).toEqual([spot.id, step.face === 'west' ? 'west' : 'east']);
          if (step.look === 'walk') expect([spot.id, step.to === undefined]).toEqual([spot.id, false]);
          if (step.look === 'walk' && step.to) {
            const x = ((step.to.x - at.x) * width) / 100, y = ((step.to.y - at.y) * height) / 100;
            if (Math.hypot(x, y) >= 2) expect([spot.id, facing(step, at, width, height)]).toEqual([spot.id, heading(x, y)]);
          }
          if (step.to && !step.ride) at = step.to;
        }
      }
    });
  });
  it('leaves floating, swinging and hopping sideways alone', () => {
    const to = { x: 50, y: 40 };
    expect(facing({ ms: 1, look: 'stand', face: 'south', to }, { x: 50, y: 50 }, 400, 800)).toBe('south');
    expect(facing({ ms: 1, look: 'walk', face: 'east', to }, to, 400, 800)).toBe('east');
  });
  it('sits sideways in an idle moment too', () => {
    const random = dice(3);
    for (let i = 0; i < 200; i++) {
      const step = habit(i % 2 === 0, random);
      if (step?.look === 'sit') expect(['east', 'west']).toContain(step.face);
    }
  });
  it.each(places)('lets Pip and the puppy stroll along a street in place %i', (theme) => {
    for (const lane of animalLanes(pedestrianLanes(walkingMap(theme), theme)).slice(0, 2)) expect(lane.a.y).toBe(lane.b.y);
  });
});
