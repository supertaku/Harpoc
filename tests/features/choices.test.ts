import { describe, expect, it, jest } from '@jest/globals';
import { answerFor, firstAnswer, leftBehind, questionsIn, type Row } from '../../src/features/import/choices';
import type { Found } from '../../src/features/import/logins';

const mockFiles = new Map<string, string>();
jest.mock('expo-file-system', () => ({
  Paths: { document: '/' },
  File: class {
    name: string;
    constructor(_: string, name: string) { this.name = name; }
    get exists() { return mockFiles.has(this.name); }
    write(text: string) { mockFiles.set(this.name, text); }
    textSync() { return mockFiles.get(this.name)!; }
    delete() { mockFiles.delete(this.name); }
  },
}));

import { putOff, putOffFor } from '../../src/features/pocket/prefs';

const found = (password: string, more: Partial<Found> = {}): Found => ({ name: 'Shop', identity: 'ana', password, memo: '', sites: [], packages: [], ...more });
const row = (i: number, password: string, match: Row['match'], more?: Partial<Found>): Row => ({ i, match, found: found(password, more) });

describe('one login with several passwords', () => {
  it('asks once about two new ones, and suggests the newest', () => {
    const rows = [row(0, 'old', { kind: 'new' }, { changedAt: 5, sites: ['a.com'], memo: 'one' }), row(1, 'newer', { kind: 'also', of: 0 } as Row['match'], { changedAt: 9, sites: ['b.com'], memo: 'two' }), row(2, 'x', { kind: 'new' })];
    const [question, ...rest] = questionsIn(rows);
    expect(rest).toEqual([]);
    expect(firstAnswer(question!)).toBe(1);
    const [choice, ...more] = answerFor(question!, 1);
    expect(more).toEqual([]);
    expect(choice!.found).toMatchObject({ password: 'newer', sites: ['b.com', 'a.com'], memo: 'two\n\none' });
    expect(choice!.earlier).toEqual(['old']);
    expect(answerFor(question!, 'all')).toHaveLength(2);
  });
  it('keeps the one that is here unless someone asks', () => {
    const [question] = questionsIn([row(0, 'other', { kind: 'changed', id: 7 } as Row['match'])]);
    expect(firstAnswer(question!)).toBe('here');
    expect(answerFor(question!, 'here')).toEqual([]);
    expect(answerFor(question!, 0)[0]).toMatchObject({ replaces: 7, found: { password: 'other' } });
  });
});

describe('who stays behind', () => {
  it('names everyone who is not in Harpoc, before the notes are deleted', () => {
    const rows = [row(0, 'a', { kind: 'new' }, { name: 'Ticked' }), row(1, 'b', { kind: 'new' }, { name: 'Unticked' }),
      row(2, 'c', { kind: 'here', id: 4 }, { name: 'Same' }), row(3, 'd', { kind: 'here', id: 5, asks: true }, { name: 'Guarded' }),
      row(4, 'e', { kind: 'changed', id: 6, like: 'sure' }, { name: 'Changed' }), row(5, 'a', { kind: 'twice', of: 0 }, { name: 'Ticked' }),
      row(6, 'f', { kind: 'here', id: 7, extra: true }, { name: 'Richer' })];
    const questions = questionsIn(rows), list = { rows, questions, skipped: [{ name: 'Short', why: 'threeLines' as const }] };
    expect(leftBehind({ ...list, ticked: new Set([0, 6]), answers: new Map() })).toEqual(['Short', 'Unticked',
      'Guarded (it has a secret question)', 'Changed (I kept the password that was here)']);
    expect(leftBehind({ ...list, ticked: new Set([0, 1]), answers: new Map([[4, 4]]) })).toEqual(['Short', 'Guarded (it has a secret question)', 'Richer (new details)']);
  });
  it('keeps two new ones apart when they only might be the same', () => {
    const [question] = questionsIn([row(0, 'a', { kind: 'new' }), row(1, 'b', { kind: 'also', of: 0, like: 'maybe' })]);
    expect(firstAnswer(question!)).toBe('all');
  });
});

describe('a reminder put off', () => {
  it('comes back when its time is over, and when the clock is wrong', () => {
    expect(putOffFor('backup-later', 1000)).toBe(false);
    putOff('backup-later');
    const since = Number(mockFiles.get('backup-later'));
    expect(putOffFor('backup-later', 1000, since + 999)).toBe(true);
    expect(putOffFor('backup-later', 1000, since + 1000)).toBe(false);
    expect(putOffFor('backup-later', 1000, since - 5)).toBe(false);
    mockFiles.set('backup-later', 'x');
    expect(putOffFor('backup-later', 1000)).toBe(false);
  });
});
