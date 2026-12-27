import { describe, expect, it } from '@jest/globals';
import selection from '../../scripts/assets/limezu-selection.json';
import { ENVIRONMENT_ANIMATIONS } from '../../src/engine/animation/environmentAnimations';
import { periodAt, daylight } from '../../src/features/pocket/daylight';
import { isIndoor, places } from '../../src/features/pocket/maps';
import { board, type Place } from '../../src/features/pocket/maps/board';
import { templates } from '../../src/features/pocket/model';
import { evaluationPasscode } from '../../src/features/pocket/passcode';
import { doorsOf, edgeAt, fitPlace, landing } from '../../src/features/pocket/screen';

const all = templates.map(({ name }, theme): [string, Place] => [name, places[theme]!]);
describe('Living districts', () => {
  it('follows local hours through all four periods and across midnight', () => {
    expect(Array.from({ length: 24 }, (_, i) => periodAt(i))).toEqual([
      ...Array(5).fill('evening'),
      ...Array(7).fill('morning'),
      ...Array(5).fill('afternoon'),
      ...Array(2).fill('sunset'),
      ...Array(5).fill('evening'),
    ]);
    expect(new Set(Object.values(daylight).map((p) => p.join()))).toHaveProperty('size', 4);
  });
  it('keeps the public walkthrough code as four digits including its leading zero', () => {
    expect(evaluationPasscode('0109')).toBe(true);
    for (const other of ['109', '01090', ' 0109', '0000', '0108', ''])
      expect(evaluationPasscode(other)).toBe(false);
  });
  it.each(all)('furnishes %s with pictures from the selected pack only', (_name, place) => {
    const valid = new Set(selection.assets.map((a) => a.id));
    const known = (name: string) => valid.has(name.includes('.') ? name : 'prop.town.' + name);
    for (const [name] of [...place.pieces, ...(place.rugs ?? []), ...(place.food ?? [])]) expect([name, known(name)]).toEqual([name, true]);
    for (const { tile } of place.floors) expect([tile, valid.has(tile)]).toEqual([tile, true]);
    for (const { wall } of place.walls ?? []) expect([wall, valid.has('terrain.indoor.wall.' + wall)]).toEqual([wall, true]);
    for (const [name] of place.life ?? []) expect([name, !!ENVIRONMENT_ANIMATIONS['environment.' + name]]).toEqual([name, true]);
    for (const { cars } of place.traffic ?? []) for (const car of cars) expect([car, known(car)]).toEqual([car, true]);
    for (const make of place.scenes) for (const { picture } of make(Math.random).things ?? []) if (picture) expect([picture, known(picture)]).toEqual([picture, true]);
    expect(place.pieces.length).toBeGreaterThan(14);
  });
  it('knows which places have a roof', () => {
    expect(templates.filter((_, theme) => isIndoor(theme)).map(({ name }) => name)).toEqual(['Library', 'Café', 'Office', 'Cozy home', 'Music studio', 'Museum']);
  });
});

describe('One place on one screen', () => {
  const bars = { top: 88, bottom: 178 };
  it('keeps all twelve spots clear of the bars on every phone', () => {
    for (const [width, height] of [[320, 568], [360, 640], [360, 740], [360, 800], [393, 852], [411, 891], [430, 932], [800, 1280]] as const) {
      const fit = fitPlace(width, height, bars.top, bars.bottom);
      expect(fit.top).toBeGreaterThanOrEqual(0);
      expect(fit.top + fit.height).toBeLessThanOrEqual(height + 0.01);
      expect(fit.left * 2 + fit.width).toBeCloseTo(width);
      expect(fit.top + (45 / board.height) * fit.height).toBeGreaterThanOrEqual(bars.top - 0.01);
      expect(fit.top + (378 / board.height) * fit.height).toBeLessThanOrEqual(height - bars.bottom + 0.01);
    }
    // Tall phones use the whole screen.
    expect(fitPlace(411, 1000, bars.top, bars.bottom)).toEqual({ left: 0, top: 0, width: 411, height: 1000 });
  });
  it.each(all)('puts the arrows of %s where nobody sits', (_name, place) => {
    const doors = doorsOf(place);
    for (const [dir, { x, y }] of Object.entries(doors)) {
      const wide = dir === 'west' || dir === 'east' ? 7 : 14, tall = dir === 'west' || dir === 'east' ? 12 : 6;
      const covered = place.seats.filter((seat) => {
        const a = (seat.x / 100) * board.width, b = (seat.y / 100) * board.height;
        return Math.abs(a - x) < wide + 8 && y + tall > b - 52 && y - tall < b;
      });
      expect([dir, covered.length]).toEqual([dir, 0]);
    }
  });
  it.each(all)('finds the spot in %s somebody is dropped on', (_name, place) => {
    place.seats.forEach((seat, i) => expect(landing(place, { x: seat.x / 100, y: seat.y / 100 })).toBe(i));
    expect(landing(place, { x: 0.5, y: 0.99 })).toBeUndefined();
  });
  it('carries somebody out over an edge, never by accident', () => {
    expect(edgeAt({ x: 5, y: 400 }, 400, 800)).toBe('west');
    expect(edgeAt({ x: 396, y: 400 }, 400, 800)).toBe('east');
    expect(edgeAt({ x: 200, y: 20 }, 400, 800)).toBe('north');
    expect(edgeAt({ x: 200, y: 400 }, 400, 800)).toBeUndefined();
    expect(edgeAt({ x: 200, y: 790 }, 400, 800)).toBe('south');
    // That corner belongs to the exit door.
    expect(edgeAt({ x: 60, y: 790 }, 400, 800)).toBeUndefined();
  });
});
