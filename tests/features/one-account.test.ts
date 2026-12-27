import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import type { DemoSession, Twin } from '../../src/features/demo/session';

const asked: { text: string }[][] = [];
jest.mock('../../src/features/pocket/Ask', () => ({ Alert: { alert: (_title: string, _text: string, choices: { text: string }[]) => asked.push(choices) } }));

import { templates } from '../../src/features/pocket/model';
import { askAboutTwin } from '../../src/features/pocket/twins';

const names = () => asked.at(-1)!.map(({ text }) => text);
function ask(twin: Partial<Twin>) {
  askAboutTwin({} as DemoSession, { friend: { id: 1, name: 'Mail' }, asks: false, same: false, like: 'maybe', ...twin } as Twin,
    { name: 'Mail', identity: 'ana', password: 'x', memo: '' }, { open: () => undefined, keepBoth: () => undefined, failed: () => undefined, guarded: false });
  return names();
}

// In the real world one username opens one account in an app, so Harpoc keeps one login for it.
describe('one account, one login', () => {
  beforeEach(() => { asked.length = 0; });
  it('never offers to keep the same username twice for one app or website', () => {
    expect(ask({ like: 'sure' })).toEqual(['Update its password', 'Open it', 'Go back']);
    expect(ask({ like: 'sure', same: true })).toEqual(['Open it', 'Go back']);
    expect(ask({ like: 'sure', friend: { id: 1, name: 'Mail', deletedAt: 5 } as Twin['friend'] })).toEqual(['Bring it back', 'Go back']);
  });
  it('still lets two that only look alike stay apart', () => {
    expect(ask({ like: 'maybe' })).toContain('Keep both');
    expect(ask({ like: 'maybe', friend: { id: 1, name: 'Mail', deletedAt: 5 } as Twin['friend'] })).toContain('Save as a new one');
  });
});

// Yellow is the one thing to do next. Look and feel in docs/ASSETS.md.
describe('buttons', () => {
  const files = ['pocket', 'import', 'howto'].flatMap((folder) => readdirSync('src/features/' + folder).filter((name) => name.endsWith('.tsx')).map((name) => `src/features/${folder}/${name}`));
  it('are only words for Cancel, Later and their like', () => {
    const quiet = files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/<Wide look="quiet"[^>]*?label=(?:"([^"]+)"|\{([^}]+)\})/g)].map((match) => match[1] ?? match[2]!));
    expect(quiet.length).toBeGreaterThan(3);
    for (const label of quiet) expect(label).toMatch(/Cancel|Later|Not now|Skip|Keep|type my own/);
  });
  it('that can’t be taken back never look like the main one', () => {
    for (const file of files) expect(readFileSync(file, 'utf8')).not.toMatch(/look="main"[^>]*label="(Delete (login|note|all)|Forget)/);
  });
});

describe('a new place', () => {
  it('offers the four everyday places first, and every other one after them', () => {
    const source = readFileSync('src/features/pocket/Places.tsx', 'utf8');
    const first = [...source.match(/const useful = (.*) as const;/)![1]!.matchAll(/\['([^']+)', '([^']+)'\]/g)].map((match) => match[1]);
    expect(first).toEqual(['Office', 'Downtown', 'Café', 'Cozy home']);
    for (const name of first) expect(templates.map((template) => template.name)).toContain(name);
  });
});
