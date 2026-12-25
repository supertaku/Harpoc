import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { demos } from '../../src/features/howto/demos';
import { groups, mostAsked, questions } from '../../src/features/howto/questions';
import { findQuestions } from '../../src/features/howto/search';
import { offLimits } from '../../src/features/howto/perform';

// The list the owner approved, group by group, and the features added since.
const approved: Record<string, string[]> = {
  start: ['add', 'import', 'notes-in', 'find', 'copy', 'see'],
  filling: ['fill-on', 'fill-app', 'fill-site', 'fill-save', 'fill-why', 'fill-bank'],
  changing: ['change', 'strong', 'rename', 'delete', 'restore', 'earlier', 'details', 'twins'],
  notes: ['note', 'secret', 'unsecret', 'wifi'],
  characters: ['dress', 'icon', 'picture', 'move', 'extra'],
  places: ['visit', 'build', 'place-name'],
  safe: ['lock', 'fingerprint', 'forgot', 'backup', 'use-backup', 'new-phone', 'lost-phone', 'trusted', 'timing', 'checkup', 'take-out', 'practise', 'is-safe'],
  look: ['sounds', 'hear', 'big-text', 'movement', 'quiet', 'sky', 'hide-icons', 'list-first'],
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
    ['pocket/Settings.tsx', ['Filling in passwords', 'Lock and backup', 'Sound and look', 'Sounds', 'Movement', 'Icons in town', 'Start with My logins', 'Night']],
    ['pocket/AwayTime.tsx', ['Lock after leaving Harpoc', 'Lock after leaving: ', 'Right away', '1 minute', '5 minutes']],
    ['pocket/Home.tsx', ['Move them in', 'Rename', 'Save name', 'Use this icon']],
    ['pocket/FillSetup.tsx', ['Choose Harpoc']], ['pocket/TakeOut.tsx', ['Make the file']], ['pocket/Backup.tsx', ['Bring it in']],
    ['pocket/LockScreen.tsx', ['Open Harpoc', 'Use master password', 'Set up Harpoc', 'I have a backup']], ['customization/AppearanceEditor.tsx', ['Surprise me', 'Looks good!']],
  ])('%s still says the same', (file, names) => {
    for (const name of names) {
      expect(read(file)).toContain(name);
      expect(read('howto/stage.tsx') + read('howto/examples.tsx')).toContain(name);
    }
  });
});

describe('How-to search', () => {
  it.each([
    ['copy', 'copy'], ['how do i copy my password', 'copy'], ['paste', 'copy'],
    ['forgot', 'forgot'], ['i forgot my password', 'forgot'], ['cant remember master password', 'forgot'],
    ['new phone', 'new-phone'], ['bought a new cellphone', 'new-phone'], ['transfer to another phone', 'new-phone'],
    ['facebook won’t fill', 'fill-why'], ["facebook won't fill", 'fill-why'], ['not working', 'fill-why'],
    ['too many logins', 'find'], ['where is my netflix', 'find'], ['search', 'find'],
    ['stolen', 'lost-phone'], ['lost my phone', 'lost-phone'], ['phone broke', 'lost-phone'], ['family emergency', 'trusted'],
    ['google passwords', 'import'], ['bitwarden', 'import'], ['move from lastpass', 'import'],
    ['mute', 'sounds'], ['no sound', 'sounds'], ['dizzy', 'movement'], ['moon', 'quiet'],
    ['backup', 'backup'], ['back up', 'backup'], ['bakcup', 'backup'], ['undo delete', 'restore'], ['deleted by mistake', 'restore'],
    ['delete account', 'delete'], ['wifi password', 'note'], ['gcash', 'fill-bank'], ['bank blocks', 'fill-bank'],
    ['fingerprint', 'fingerprint'], ['finger print', 'fingerprint'], ['change password', 'change'], ['weak passwords', 'checkup'],
    ['photo', 'picture'], ['clothes', 'dress'], ['atm pin', 'details'], ['old password', 'earlier'], ['keeps locking', 'timing'],
    ['turn on autofill', 'fill-on'], ['log in to website', 'fill-site'], ['export', 'take-out'], ['strong pasword', 'strong'], ['add', 'add'],
  ])('“%s” finds %s', (query, id) => {
    expect(findQuestions(query).slice(0, 2).map((item) => item.id)).toContain(id);
  });
  // Asked in other people's words, by someone who hadn't read the help. Twenty of these must land in the first three.
  it('answers what people really type', () => {
    const asked: [string, string[]][] = [
      ['why can’t I hear anything', ['hear']], ['no sound even if it’s on', ['hear']], ['app is silent', ['hear']],
      ['i have two of the same login', ['twins']], ['remove duplicates', ['twins']], ['i bought a new phone', ['new-phone']],
      ['my phone was stolen', ['lost-phone']], ['transfer everything to my other phone', ['new-phone']], ['i forgot my master password', ['forgot']],
      ['face unlock not working', ['fingerprint']], ['how to change my netflix password', ['change']], ['is it safe', ['is-safe']],
      ['can hackers see my passwords', ['is-safe']], ['it doesn’t pop up when i log in', ['fill-why', 'fill-app']], ['chrome doesn’t suggest harpoc', ['fill-on', 'fill-why', 'fill-site']],
      ['i deleted something by mistake', ['restore']], ['share wifi password with family', ['wifi']], ['make the letters bigger', ['big-text']],
      ['stop the characters from moving', ['movement']], ['export to another password manager', ['take-out']], ['my passwords are in my notes', ['notes-in']], ['is there dark mode', ['sky']],
    ];
    const missed = asked.filter(([query, ids]) => !findQuestions(query).slice(0, 3).some(({ id }) => ids.includes(id))).map(([query]) => query);
    expect(asked.length - missed.length >= 20 ? [] : missed).toEqual([]);
  });
  it('finds every question by its own words', () => {
    for (const item of questions) expect(findQuestions(item.question)[0]!.id).toBe(item.id);
  });
  it('says so when nothing fits, and has something to offer', () => {
    for (const query of ['', '   ', '?!', 'xylophone', 'quinoa']) expect(findQuestions(query)).toEqual([]);
    expect(mostAsked).toHaveLength(5);
  });
});
