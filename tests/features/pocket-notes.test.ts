import { it, expect } from '@jest/globals';
import { DemoSession } from '../../src/features/demo/session';
const who = (id: number) => ({ id, name: 'A note', identity: '', space: 0, sprite: id, badge: '📝', note: true });

it('keeps notes session-only and uses the optional answer and timeout', () => {
  const session = new DemoSession();
  expect(session.addNote(17, '   ', undefined, undefined, who(17))).toBe(false);
  expect(session.addNote(17, 'one', 'Q', undefined, who(17))).toBe(false);
  expect(session.addNote(17, 'one\ntwo', 'Q', 'A', who(17))).toBe(true);
  expect(session.addNote(17, 'overwrite', undefined, undefined, who(17))).toBe(false);
  for (let i = 0; i < 3; i++) expect(session.reveal(17, 'no', 0).status).toBe(i === 2 ? 'running' : 'wrong');
  expect(session.reveal(17, 'A', 1000).status).toBe('unavailable');
  expect(session.reveal(17, 'A', 60001)).toEqual({ status: 'visible', value: 'one\ntwo' });
  session.clear();
  expect(session.reveal(17, 'A').status).toBe('unavailable');
});
