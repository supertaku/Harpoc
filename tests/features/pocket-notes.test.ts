import { it, expect } from '@jest/globals';
import { DemoSession } from '../../src/features/demo/session';
import { slideOffset } from '../../src/features/pocket/tilt';
it('keeps notes session-only and uses the optional answer and timeout', () => {
  const session = new DemoSession([]);
  expect(session.addNote(17, '   ')).toBe(false);
  expect(session.addNote(17, 'one', 'Q')).toBe(false);
  expect(session.addNote(17, 'one\ntwo', 'Q', 'A')).toBe(true);
  expect(session.addNote(17, 'overwrite')).toBe(false);
  for (let i = 0; i < 3; i++) expect(session.reveal(17, 'no', 0).status).toBe(i === 2 ? 'running' : 'wrong');
  expect(session.reveal(17, 'A', 1000).status).toBe('unavailable');
  expect(session.reveal(17, 'A', 60001)).toEqual({ status: 'visible', value: 'one\ntwo' });
  session.clear();
  expect(session.reveal(17, 'A').status).toBe('unavailable');
});
it('turns left and right tilt into bounded lateral motion and ignores tremors', () => {
  expect(slideOffset(-0.4, true)).toBeGreaterThan(0);
  expect(slideOffset(0.4, true)).toBeLessThan(0);
  expect(slideOffset(-0.4, false)).toBeLessThan(0);
  expect(slideOffset(-0.02, true)).toBe(0);
  expect(slideOffset(1, true)).toBe(-54);
});
