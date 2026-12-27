import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { demos } from '../../src/features/howto/demos';
import { groups, mostAsked, questions } from '../../src/features/howto/questions';
import { findQuestions } from '../../src/features/howto/search';
import { offLimits } from '../../src/features/howto/perform';

// The list the owner approved: only what is hard to find or to do. Everything else has to explain itself on its own screen.
const approved: Record<string, string[]> = {
  start: ['add', 'import', 'sort', 'notes-in', 'find', 'fill-on'],
  safe: ['forgot', 'backup', 'use-backup', 'new-phone', 'lost-phone', 'trusted', 'take-out', 'is-safe'],
};

describe('How-to questions', () => {
  it('has every approved question, once, in its group', () => {
    expect(groups.map(({ id }) => id)).toEqual(Object.keys(approved));
    for (const [group, ids] of Object.entries(approved))
      expect(questions.filter((item) => item.group === group).map(({ id }) => id as string).sort()).toEqual([...ids].sort());
    expect(new Set(questions.map(({ question }) => question)).size).toBe(questions.length);
  });
  it.each(questions.map((item) => [item.question, item] as const))('%s', (_question, item) => {
    expect(item.question.endsWith('?')).toBe(true);
    expect(item.steps.length).toBeGreaterThanOrEqual(2);
    expect(item.steps.length).toBeLessThanOrEqual(4);
    for (const step of item.steps) expect(step.length).toBeLessThan(150);
    expect(item.words.length).toBeGreaterThan(2);
    const { steps } = demos[item.id];
    expect(steps[0]!.say).toBeTruthy();
    // Short enough to read before the finger moves on.
    for (const { say } of steps) expect(say?.length ?? 0).toBeLessThan(100);
  });
  it('only points at buttons that reach outside a lesson', () => {
    for (const { steps } of Object.values(demos))
      for (const { tap, then } of steps) if (tap && offLimits.test(tap)) expect(then).toBeDefined();
  });
});

// Most lessons press the real panels. These parts are redrawn for them, so their names must keep up.
describe('Redrawn buttons', () => {
  const read = (file: string) => readFileSync(path.join(__dirname, '../../src/features', file), 'utf8');
  it.each([
    ['pocket/Settings.tsx', ['Filling in passwords', 'Lock and backup', 'Sound and look']],
    ['pocket/AwayTime.tsx', ['Lock after leaving Harpoc', 'Lock after leaving: ', 'Right away', '1 minute', '5 minutes']],
    ['pocket/FillSetup.tsx', ['Choose Harpoc']], ['pocket/TakeOut.tsx', ['Make the file']], ['pocket/Backup.tsx', ['Bring it in']],
    ['pocket/LockScreen.tsx', ['Open Harpoc', 'Use master password', 'Set up Harpoc', 'I have a backup']],
  ])('%s still says the same', (file, names) => {
    for (const name of names) {
      expect(read(file)).toContain(name);
      expect(read('howto/stage.tsx') + read('howto/examples.tsx')).toContain(name);
    }
  });
});

describe('How-to search', () => {
  it.each([
    ['forgot', 'forgot'], ['i forgot my password', 'forgot'], ['cant remember master password', 'forgot'],
    ['new phone', 'new-phone'], ['bought a new cellphone', 'new-phone'], ['transfer to another phone', 'new-phone'],
    ['facebook won’t fill', 'fill-on'], ["facebook won't fill", 'fill-on'], ['not working', 'fill-on'], ['turn on autofill', 'fill-on'],
    ['too many logins', 'find'], ['where is my netflix', 'find'], ['search', 'find'],
    ['stolen', 'lost-phone'], ['lost my phone', 'lost-phone'], ['phone broke', 'lost-phone'], ['family emergency', 'trusted'],
    ['google passwords', 'import'], ['bitwarden', 'import'], ['move from lastpass', 'import'],
    ['backup', 'backup'], ['back up', 'backup'], ['bakcup', 'backup'], ['restore', 'use-backup'], ['export', 'take-out'], ['add', 'add'],
  ])('“%s” finds %s', (query, id) => {
    expect(findQuestions(query).slice(0, 2).map((item) => item.id)).toContain(id);
  });
  // Asked in other people's words, by someone who hadn't read the help. All but one must land in the first three.
  it('answers what people really type', () => {
    const asked: [string, string[]][] = [
      ['i bought a new phone', ['new-phone']], ['my phone was stolen', ['lost-phone']], ['transfer everything to my other phone', ['new-phone']],
      ['i forgot my master password', ['forgot']], ['is it safe', ['is-safe']], ['can hackers see my passwords', ['is-safe']],
      ['it doesn’t pop up when i log in', ['fill-on']], ['chrome doesn’t suggest harpoc', ['fill-on']], ['export to another password manager', ['take-out']],
      ['my passwords are in my notes', ['notes-in']], ['how do i save my gmail password', ['add']], ['give my wife access', ['trusted']],
      ['my phone is broken', ['lost-phone']], ['i reinstalled the app', ['use-backup']], ['put a copy on my computer', ['backup']],
    ];
    const missed = asked.filter(([query, ids]) => !findQuestions(query).slice(0, 3).some(({ id }) => ids.includes(id))).map(([query]) => query);
    expect(asked.length - missed.length >= asked.length - 1 ? [] : missed).toEqual([]);
  });
  it('finds every question by its own words', () => {
    for (const item of questions) expect(findQuestions(item.question)[0]!.id).toBe(item.id);
  });
  it('says so when nothing fits, and has something to offer', () => {
    for (const query of ['', '   ', '?!', 'xylophone', 'quinoa']) expect(findQuestions(query)).toEqual([]);
    expect(mostAsked).toHaveLength(5);
  });
});
