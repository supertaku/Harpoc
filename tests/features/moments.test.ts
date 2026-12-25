import { describe, expect, it } from '@jest/globals';
import { backupOverdue, dizzyAt, isLate, longWait, oneNight, tapsInARow } from '../../src/features/pocket/moments';

const at = (hour: number, minute = 0) => new Date(2026, 11, 25, hour, minute);

describe('Pip’s rare moments', () => {
  it('puts the nightcap on from eleven until four', () => {
    expect([at(23), at(23, 59), at(0), at(3, 59)].every(isLate)).toBe(true);
    expect([at(4), at(12), at(22, 59)].some(isLate)).toBe(false);
  });
  it('says it once a night, and again the next night', () => {
    const first = at(23).getTime();
    expect(at(23).getTime() + 5 * 3_600_000 - first).toBeLessThan(oneNight);
    // Opened at the very end of one night, then at the very start of the next.
    expect(19 * 3_600_000).toBeGreaterThan(oneNight);
  });
  it('gets dizzy only from quick taps in a row', () => {
    let row = 0;
    for (let i = 0; i < dizzyAt; i++) row = tapsInARow(row, i ? 200 : 60_000);
    expect(row).toBe(dizzyAt);
    expect(tapsInARow(row, 900)).toBe(1);
    // The phone's clock was turned back.
    expect(tapsInARow(row, -5000)).toBe(1);
  });
  it('packs the suitcase only for an old backup that misses something', () => {
    const now = 1_800_000_000_000;
    expect(backupOverdue(undefined, now)).toBe(false);
    expect(backupOverdue({ time: now - longWait - 1, changes: 0 }, now)).toBe(false);
    expect(backupOverdue({ time: now - longWait, changes: 3 }, now)).toBe(false);
    expect(backupOverdue({ time: now - longWait - 1, changes: 1 }, now)).toBe(true);
  });
});
