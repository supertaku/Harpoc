import { describe, expect, it } from '@jest/globals';
import { DemoSession } from '../../src/features/demo/session';
import {
  neighbor,
  templates,
  search,
  spaces,
  members,
  locate,
} from '../../src/features/pocket/model';
import { sample, sampleSpaces } from '../helpers/sample';
import { isIndoor } from '../../src/features/pocket/indoor';
import { arrival, banks, exitAt, footprints, ground, shoreline } from '../../src/features/pocket/geography';

const who = (id: number) => ({ id, name: 'Someone', identity: '', space: 0, sprite: id, badge: '⭐' });

describe('Pip’s fictional session', () => {
  it('limits guessing per account, including the last millisecond', () => {
    const s = new DemoSession();
    expect(s.add(1, { password: 'first' }, who(1))).toBe(true);
    expect(s.add(2, { password: 'sample', question: 'fruit?', answer: 'mango' }, who(2))).toBe(true);
    expect(s.reveal(2, 'Mango', 0)).toEqual({ status: 'wrong', left: 2 });
    expect(s.reveal(2, '', 2)).toEqual({ status: 'wrong', left: 1 });
    expect(s.reveal(2, 'apple', 3).status).toBe('running');
    expect(s.remaining(2, 3)).toBe(60);
    expect(s.reveal(1, '', 4).status).toBe('visible');
    expect(s.reveal(2, 'mango', 60002).status).toBe('unavailable');
    expect(s.remaining(2, 60002)).toBe(1);
    expect(s.reveal(2, 'mango', 60003)).toEqual({ status: 'visible', value: 'sample' });
    expect(s.reveal(2, 'pear', 60004)).toEqual({ status: 'wrong', left: 2 });
    s.clear();
    expect(s.question(2)).toBeUndefined();
    expect(s.reveal(2, 'mango').status).toBe('unavailable');
  });
  it('rejects mismatched guards and duplicate records', () => {
    const s = new DemoSession();
    expect(s.add(1, { password: 'first' }, who(1))).toBe(true);
    expect(s.add(1, { password: 'sample' }, who(1))).toBe(false);
    expect(s.add(2, { password: 'sample', answer: 'test' }, who(2))).toBe(false);
    expect(s.add(2, { password: 'sample', question: 'test' }, who(2))).toBe(false);
    expect(s.add(2, { password: ' ' }, who(2))).toBe(false);
  });
});

describe('Pocket scenes', () => {
  it('keeps landings on land and all four approaches clear in each scene', () => {
    const paths = footprints.map((_, theme) => shoreline(theme, 400, 850));
    expect(new Set(paths).size).toBe(templates.length);
    footprints.forEach((_, theme) => {
      for (let i = 0; i <= 100; i++) {
        const { left, right } = banks(theme, i / 100);
        expect(left < 0.5 && right > 0.5).toBe(true);
        for (const x of [0, 1]) {
          const p = ground(theme, { x, y: i / 100 });
          const bounds = banks(theme, p.y);
          expect(p.x > bounds.left && p.x < bounds.right).toBe(true);
          expect(exitAt(p)).toBeUndefined();
        }
      }
      expect(banks(theme, 0.5)).toEqual({ left: 0, right: 1 });
    });
  });
  it('has one fresh Home and a distinct footprint for each available template', () => {
    expect(footprints).toHaveLength(templates.length);
    expect(spaces).toEqual([{ name: 'Home', theme: 14 }]);
    expect(new Set(footprints.map((f) => f.join(','))).size).toBe(templates.length);
    footprints.forEach(([w, h], i) => {
      expect([w, h]).toEqual(isIndoor(i) ? [2, 2] : [3, 3]);
      for (const dir of ['north', 'east', 'south', 'west'] as const) {
        expect(ground(i, arrival(dir))).toEqual(arrival(dir));
        expect(exitAt(arrival(dir))).toBeUndefined();
      }
    });
  });
  it('keeps every exit reciprocal and distinct even when adding custom rooms', () => {
    const inverse = { north: 'south', south: 'north', east: 'west', west: 'east' } as const;
    for (let count = 12; count < 28; count++) {
      for (let i = 0; i < count; i++) {
        for (const d of Object.keys(inverse) as (keyof typeof inverse)[]) {
          const j = neighbor(i, d, count);
          expect(j !== i && j >= 0 && j < count).toBe(true);
          expect(neighbor(j, inverse[d], count)).toBe(i);
        }
      }
    }
  });
  it('keeps a single starting room within the available space', () => {
    for (const dir of ['north', 'east', 'south', 'west'] as const) expect(neighbor(0, dir, 1)).toBe(0);
  });
  it('searches across identities and locates the right page without cloning residents', () => {
    expect(search(sample, sampleSpaces, 'bank')).toHaveLength(3);
    expect(search(sample, sampleSpaces, ' STUDIO@ gmail ')).toEqual([sample[5]]);
    expect(search(sample, sampleSpaces, 'piko@').length).toBeGreaterThan(3);
    expect(locate(sample, sample[14]!)).toEqual({ room: 11, page: 0 });
    expect(members(sample, 0)).toHaveLength(0);
  });
});
