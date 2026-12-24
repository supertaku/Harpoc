import { describe, it, expect } from '@jest/globals';
import {
  activeAt,
  readPlan,
  toggleNow,
  shiftTime,
  clockText,
  defaultPlan,
} from '../../src/features/pocket/quiet';
import { markers, search } from '../../src/features/pocket/model';
import { sample, sampleSpaces as spaces } from '../helpers/sample';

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
