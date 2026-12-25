// When Pip does something out of the ordinary. Only the clock and taps decide, never a login.

/** The small hours, when an owl is awake and most people shouldn't be. */
export const isLate = (now: Date) => now.getHours() >= 23 || now.getHours() < 4;
/** Long enough to cover one night, short enough to be over by the next. */
export const oneNight = 12 * 3_600_000;

export const dizzyAt = 10;
/** Counts taps in a row. A pause starts again. */
export const tapsInARow = (before: number, gap: number) => (gap >= 0 && gap < 900 ? before + 1 : 1);

export const longWait = 14 * 86_400_000;
export type LastBackup = { time: number; changes: number; older?: boolean };
/** There is a backup, but it's old and things have changed since. */
export const backupOverdue = (last: LastBackup | undefined, now = Date.now()) =>
  !!last && last.changes > 0 && now - last.time > longWait;
