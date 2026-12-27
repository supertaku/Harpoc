import { describe, expect, it, jest } from '@jest/globals';
import { answerFor, firstAnswer, gather, leftBehind, questionsIn } from '../../src/features/import/choices';
import { spotsPerPage } from '../../src/features/pocket/seating';
import { DemoSession, keepDeletedMs } from '../../src/features/demo/session';
import type { SaveResult, VaultBridge } from '../../src/features/demo/autofill';

const app = { packageName: 'example.test.app', label: 'Example', signers: 'certificate' };
const friend = { id: 0, name: 'Social', identity: 'example-user', badge: '📱', space: 0, sprite: 0 };

// Behaves like the phone's storage: one document, refused when it isn't the next revision.
function phone(stored = '{}') {
  const state = { stored, changed: false, active: true };
  const bridge = {
    vaultActive: jest.fn(() => state.active),
    saveVault: jest.fn((_token: string, payload: string): SaveResult => {
      const current = JSON.parse(state.stored).revision ?? 0;
      if (JSON.parse(payload).revision !== current + 1) {
        state.changed = true;
        return 'stale';
      }
      state.stored = payload;
      return 'saved';
    }),
    vaultChanged: jest.fn(() => state.changed),
    reloadVault: jest.fn((_token: string): string | null => {
      state.changed = false;
      return state.stored;
    }),
    closeVault: jest.fn<(token: string) => void>(),
    listAutofillApps: jest.fn(() => [app]),
    readSite: jest.fn((address: string) => (address.includes('.') ? address.replace(/^https:\/\/(www\.)?/, '') : null)),
  } satisfies VaultBridge;
  return { bridge, state, doc: () => JSON.parse(state.stored) };
}
const open = (bridge: VaultBridge, payload = '{}') => DemoSession.fromVault('token', payload, bridge);

// A sign-in screen writes straight to storage while the town is open.
function outside(state: { stored: string; changed: boolean }, change: (doc: any) => void) {
  const doc = JSON.parse(state.stored);
  change(doc);
  doc.revision += 1;
  state.stored = JSON.stringify(doc);
  state.changed = true;
}

describe('where a login fills in', () => {
  it('is only available for saved logins, with several apps and websites each', () => {
    const { bridge, state } = phone();
    const visit = new DemoSession();
    expect(visit.add(0, { password: 'fixture' }, friend)).toBe(true);
    expect(visit.fillAvailable).toBe(false);
    expect(visit.addApp(0, app)).toBe(false);
    const session = open(bridge);
    expect(session.add(0, { password: 'fixture' }, friend)).toBe(true);
    expect(session.addApp(0, app, 'image')).toBe(true);
    expect(session.addSite(0, 'https://www.example.com')).toBe('example.com');
    expect(session.addSite(0, 'example.com')).toBe('example.com');
    expect(session.addSite(0, 'not a site')).toBeUndefined();
    expect(session.fillsIn(0)).toEqual({ portrait: 'image', apps: [app], sites: ['example.com'] });
    session.clear();
    const again = open(bridge, state.stored);
    expect(again.fillsIn(0)).toEqual({ portrait: 'image', apps: [app], sites: ['example.com'] });
    expect(again.removeApp(0, app.packageName)).toBe(true);
    expect(again.removeSite(0, 'example.com')).toBe(true);
    expect(again.fillsIn(0)).toEqual({ portrait: 'image', apps: [], sites: [] });
  });

  it('refuses notes, questions, missing logins and an app with another certificate', () => {
    const { bridge } = phone();
    const session = open(bridge);
    session.add(0, { password: 'fixture', question: 'Fruit?', answer: 'Mango' }, friend);
    session.addNote(1, 'A note', undefined, undefined, { ...friend, id: 1, note: true });
    session.add(2, { password: 'fixture' }, { ...friend, id: 2 });
    expect(session.addApp(0, app)).toBe(false);
    expect(session.addApp(1, app)).toBe(false);
    expect(session.addApp(9, app)).toBe(false);
    expect(session.addApp(2, { ...app, signers: 'someone else' })).toBe(false);
    expect(session.setPortraits(new Map([[0, 'a'], [1, 'b'], [2, 'c']]))).toBe(true);
    expect([0, 1, 2].map((id) => session.fillsIn(id)?.portrait)).toEqual([undefined, undefined, 'c']);
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.setPortraits(new Map([[2, 'c']]))).toBe(true);
    expect(bridge.saveVault).toHaveBeenCalledTimes(saves);
  });

  it('drops the places to fill when a question is added, and asks for the answer to remove it', () => {
    const { bridge } = phone();
    const session = open(bridge);
    session.add(0, { password: 'fixture' }, friend);
    session.addApp(0, app);
    expect(session.addQuestion(0, 'Fruit?', 'Mango')).toBe(true);
    expect(session.fillsIn(0)).toBeUndefined();
    expect(session.removeQuestion(0, 'Pear')).toBe('wrong');
    expect(session.removeQuestion(0, 'Mango')).toBe('removed');
    expect(session.reveal(0)).toEqual({ status: 'visible', value: 'fixture' });
  });
});

describe('protected logins', () => {
  it('starts with one Home full of free characters, and restores everything after locking', () => {
    const { bridge, state, doc } = phone();
    const session = open(bridge);
    expect(session.persistent).toBe(true);
    expect(session.rooms).toEqual([{ name: 'Home', theme: 14 }]);
    expect(session.friends).toHaveLength(spotsPerPage);
    expect(session.friends.every((person) => person.empty)).toBe(true);
    const others = session.friends.slice(1);
    expect(session.reveal(0)).toEqual({ status: 'unavailable' });
    expect(session.add(0, { password: 'test password' }, friend)).toBe(true);
    expect(session.edit(0, { name: ' Social two ', identity: 'new-user', password: 'replacement' })).toBe(true);
    expect(session.edit(0, { name: ' ' })).toBe(false);
    expect(doc().friends[0]).toMatchObject({ name: 'Social two', identity: 'new-user' });
    session.clear();
    expect(bridge.closeVault).toHaveBeenCalledWith('token');
    expect(session.friends).toEqual([]);
    expect(session.reveal(0)).toEqual({ status: 'unavailable' });
    expect(session.add(1, { password: 'Late entry' }, { ...friend, id: 1 })).toBe(false);
    const restored = open(bridge, state.stored);
    expect(restored.friends.slice(1)).toEqual(others);
    expect(restored.reveal(0)).toEqual({ status: 'visible', value: 'replacement' });
  });

  it('keeps deleted logins for 30 days, then lets them go for good', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.add(0, { password: 'fixture' }, friend);
    session.addApp(0, app);
    expect(session.deleteResidents([0, 1])).toBe(true);
    // A free character takes the spot of the login. Nobody takes the spot of a free character.
    expect(session.friends.map(({ id }) => id).sort((a, b) => a - b)).toEqual(Array.from({ length: spotsPerPage - 1 }, (_, i) => i + 2));
    expect(session.friends.find(({ id }) => id === spotsPerPage)).toMatchObject({ empty: true, seat: 0, space: 0 });
    expect(session.deleted.map(({ id }) => id)).toEqual([0]);
    expect(session.edit(0, { name: 'Hidden' })).toBe(false);
    expect(session.addApp(0, app)).toBe(false);
    expect(session.restore([1])).toBe(false);
    expect(session.restore([0])).toBe(true);
    expect(session.reveal(0)).toEqual({ status: 'visible', value: 'fixture' });
    expect(session.fillsIn(0)?.apps).toEqual([app]);
    expect(session.deleteResidents([0], Date.now() - keepDeletedMs - 1000)).toBe(true);
    const later = open(bridge, state.stored);
    expect(later.deleted).toEqual([]);
    expect(JSON.parse(state.stored).records).toEqual([]);
    expect(later.nextResidentId).toBe(spotsPerPage + 2);
  });

  it('keeps extra details, change dates and the last five passwords of a login', () => {
    const { bridge, state, doc } = phone();
    const session = open(bridge);
    expect(session.add(0, { password: 'first', memo: ' PIN 0000 ' }, friend)).toBe(true);
    expect(session.about(0)).toMatchObject({ memo: true, old: 0 });
    expect(session.about(0).changedAt).toBeGreaterThan(0);
    // The same password again, or a new name, is not a password change.
    session.edit(0, { name: 'Renamed', password: 'first' }, 1000);
    expect(session.about(0).old).toBe(0);
    for (let i = 1; i <= 7; i++) expect(session.edit(0, { password: 'next ' + i }, 1000 + i)).toBe(true);
    expect(doc()).toMatchObject({ version: 3 });
    const later = open(bridge, state.stored);
    expect(later.reveal(0)).toEqual({ status: 'visible', value: 'next 7' });
    expect(later.about(0)).toEqual({ memo: true, old: 5, changedAt: 1007 });
    expect(later.extras(0)?.memo).toBe('PIN 0000');
    expect(later.extras(0)?.oldPasswords[0]).toEqual({ value: 'next 6', replacedAt: 1007 });
    expect(later.edit(0, { memo: 'x'.repeat(10_001) })).toBe(false);
    expect(later.edit(0, { memo: '' })).toBe(true);
    expect(later.about(0).memo).toBe(false);
    expect(later.forgetOldPasswords(0)).toBe(true);
    expect(state.stored).not.toContain('next 6');
    expect(later.forgetOldPasswords(0)).toBe(false);
  });

  it('asks the secret question before giving extra details or earlier passwords, and keeps them when it goes', () => {
    const { bridge } = phone();
    const session = open(bridge);
    session.add(0, { password: 'old', memo: 'PIN 0000' }, friend);
    session.edit(0, { password: 'new' });
    session.addQuestion(0, 'Fruit?', 'Mango');
    expect(session.extras(0)).toBeUndefined();
    expect(session.extras(0, 'Pear')).toBeUndefined();
    expect(session.extras(0, 'Mango')).toMatchObject({ memo: 'PIN 0000', oldPasswords: [{ value: 'old' }] });
    expect(session.removeQuestion(0, 'Mango')).toBe('removed');
    expect(session.extras(0)).toMatchObject({ memo: 'PIN 0000', oldPasswords: [{ value: 'old' }] });
  });

  it('leaves notes without extras, and opens a version 2 town as it was', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.addNote(1, 'first', undefined, undefined, { ...friend, id: 1, note: true, identity: 'Private note' });
    expect(session.edit(1, { password: 'second' })).toBe(true);
    expect(session.edit(1, { memo: 'no' })).toBe(false);
    expect(session.about(1)).toEqual({ memo: false, old: 0, changedAt: undefined });
    session.add(0, { password: 'kept' }, friend);
    const old = JSON.parse(state.stored);
    old.version = 2;
    delete old.records.find(([id]: [number]) => id === 0)[1].changedAt;
    const reopened = open(bridge, JSON.stringify(old));
    expect(reopened.reveal(0)).toEqual({ status: 'visible', value: 'kept' });
    expect(reopened.friends).toEqual(session.friends);
    expect(reopened.about(0).changedAt).toBeUndefined();
  });

  it('never overwrites something a sign-in screen saved first', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.add(0, { password: 'old' }, friend);
    outside(state, (doc) => { doc.records[0][1].value = 'changed elsewhere'; });
    expect(session.addSite(0, 'example.com')).toBe('example.com');
    expect(session.reveal(0)).toEqual({ status: 'visible', value: 'changed elsewhere' });
    // Even when the notice arrives late, the save is refused and the newer copy is loaded.
    outside(state, (doc) => { doc.friends[0].name = 'Renamed elsewhere'; });
    state.changed = false;
    expect(session.edit(0, { password: 'mine' })).toBe(false);
    expect(session.friends[0]?.name).toBe('Renamed elsewhere');
    expect(session.edit(0, { password: 'mine' })).toBe(true);
    expect(JSON.parse(state.stored)).toHaveProperty('friends.0.name', 'Renamed elsewhere');
  });

  it('locks instead of showing old logins when the newer copy can’t be read', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.add(0, { password: 'old' }, friend);
    state.changed = true;
    bridge.reloadVault.mockReturnValueOnce(null);
    expect(session.refresh()).toBe(false);
    expect(session.active).toBe(false);
  });

  it('restores a login if its cosmetic seed is missing, while still rejecting a malformed account', () => {
    const { bridge, doc } = phone();
    open(bridge).add(0, { password: 'fixture-only' }, friend);
    const saved = doc();
    delete saved.friends[0].sprite;
    saved.friends[1].sprite = 4294967295;
    const reopened = open(bridge, JSON.stringify(saved));
    expect(reopened.reveal(0)).toEqual({ status: 'visible', value: 'fixture-only' });
    expect(reopened.friends.map((item) => item.sprite).slice(0, 2)).toEqual([10000, 10001]);
    saved.friends[0].id = -1;
    expect(() => open(bridge, JSON.stringify(saved))).toThrow();
  });

  it('changes nothing when a save fails, and locks if a wrong answer can’t be counted', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    const initial = session.friends;
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.add(0, { password: 'test password' }, friend)).toBe(false);
    expect(session.friends).toEqual(initial);
    expect(session.add(0, { password: 'test password', question: 'Q?', answer: 'A' }, friend)).toBe(true);
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.changePassword(0, 'rejected')).toBe(false);
    expect(session.reveal(0, 'A')).toEqual({ status: 'visible', value: 'test password' });
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.reveal(0, 'wrong')).toEqual({ status: 'error' });
    expect(session.active).toBe(false);
    const second = open(bridge, state.stored);
    state.active = false;
    expect(second.reveal(0, 'A')).toEqual({ status: 'unavailable' });
    expect(second.deleteResident(0)).toBe(false);
  });

  it('adds free characters and deletes a chosen group in one save', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    expect(session.createRoom({ name: 'Office', theme: 13 })).toBe(true);
    expect(session.addEmptyResidents(1, 0)).toBe(false);
    // Every spot in a new place is taken, and four of them come free.
    expect(session.addEmptyResidents(1, 1)).toBe(false);
    expect(session.deleteResidents(session.friends.filter(({ space }) => space === 1).slice(0, 4).map(({ id }) => id))).toBe(true);
    expect(session.addEmptyResidents(1, 5)).toBe(false);
    expect(session.addEmptyResidents(1, 4)).toBe(true);
    expect(session.friends.filter((person) => person.space === 1)).toHaveLength(spotsPerPage);
    expect(new Set(session.friends.filter((person) => person.space === 1).map(({ seat }) => seat)).size).toBe(spotsPerPage);
    session.add(0, { password: 'test password' }, friend);
    const initial = session.friends;
    expect(session.deleteResidents([0, 200])).toBe(false);
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.deleteResidents([0, 1, 2])).toBe(false);
    expect(session.friends).toEqual(initial);
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.deleteResidents([0, 1, 2])).toBe(true);
    expect(bridge.saveVault).toHaveBeenCalledTimes(saves + 1);
    expect(open(bridge, state.stored).friends).toEqual([expect.objectContaining({ empty: true, space: 0, seat: initial.find(({ id }) => id === 0)!.seat }), ...initial.filter(({ id }) => id > 2)]);
  });

  it('renames and deletes a place while keeping its logins, and remaps later places', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.createRoom({ name: 'Office', theme: 13 });
    session.createRoom({ name: 'Library', theme: 8 });
    expect(session.renameRoom(0, 'My Home')).toBe(true);
    expect(session.renameRoom(1, 'my home')).toBe(false);
    const office = spotsPerPage, library = office + spotsPerPage;
    expect(session.add(office, { password: 'keep me' }, { ...friend, id: office, space: 1, originRoom: 1, originSprite: 99 })).toBe(true);
    expect(session.addApp(office, app)).toBe(true);
    expect(session.replaceFriend({ ...session.friends.find((f) => f.id === library)!, originRoom: 2 })).toBe(true);
    expect(session.deleteRoom(0)).toBe(false);
    expect(session.deleteRoom(1)).toBe(true);
    const reopened = open(bridge, state.stored);
    expect(reopened.rooms).toEqual([{ name: 'My Home', theme: 14 }, { name: 'Library', theme: 8 }]);
    // The free characters of the deleted place left with it.
    expect(reopened.friends).toHaveLength(spotsPerPage + 1 + spotsPerPage);
    expect(reopened.friends.find((f) => f.id === office)).toMatchObject({ space: 0 });
    expect(reopened.friends.find((f) => f.id === office)?.originRoom).toBeUndefined();
    expect(reopened.friends.find((f) => f.id === library)).toMatchObject({ space: 1, originRoom: 1 });
    expect(reopened.reveal(office)).toEqual({ status: 'visible', value: 'keep me' });
    expect(reopened.fillsIn(office)?.apps).toEqual([app]);
  });
});

describe('choosing where a new login is used', () => {
  const place = (label: string) => ({ ...app, label });
  it('saves the login and its places together', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.add(0, { password: 'fixture', places: { apps: [app], sites: ['example.com'] } }, friend)).toBe(true);
    expect(bridge.saveVault.mock.calls.length).toBe(saves + 1);
    expect(session.fillsIn(0)).toEqual({ portrait: '', apps: [app], sites: ['example.com'] });
    session.clear();
    expect(open(bridge, state.stored).fillsIn(0)?.sites).toEqual(['example.com']);
  });
  it('connects only real websites, and the app that was chosen from the same maker', () => {
    const { bridge } = phone();
    const session = open(bridge);
    const fake = { ...app, signers: 'someone else' };
    expect(session.add(0, { password: 'fixture', places: { apps: [fake, { ...app, packageName: 'gone' }], sites: ['Not a site'] } }, friend)).toBe(true);
    expect(session.fillsIn(0)).toBeUndefined();
    // The name comes from the phone, never from the form.
    expect(session.add(1, { password: 'fixture', places: { apps: [place('Something else')], sites: [] } }, { ...friend, id: 1 })).toBe(true);
    expect(session.fillsIn(1)?.apps).toEqual([app]);
  });
  it('leaves them out behind a secret question, and on a visit', () => {
    const places = { apps: [app], sites: ['example.com'] };
    const session = open(phone().bridge);
    expect(session.add(0, { password: 'fixture', question: 'Pet?', answer: 'mango', places }, friend)).toBe(true);
    expect(session.fillsIn(0)).toBeUndefined();
    const visit = new DemoSession();
    expect(visit.add(0, { password: 'fixture', places }, friend)).toBe(true);
    expect(visit.fillsIn(0)).toBeUndefined();
  });
  it('gives them to the login that was here already', () => {
    const session = open(phone().bridge);
    session.add(0, { password: 'old', places: { apps: [], sites: ['first.com'] } }, friend);
    expect(session.updateFrom(0, 'new', '', { apps: [app], sites: ['example.com', 'first.com'] })).toBe(true);
    expect(session.fillsIn(0)).toEqual({ portrait: '', apps: [app], sites: ['first.com', 'example.com'] });
    expect(session.reveal(0)).toEqual({ status: 'visible', value: 'new' });
  });
});

describe('bringing logins in from a file', () => {
  const found = (name: string, password = 'made-up', more = {}) =>
    ({ name, identity: 'ana@example.com', password, memo: '', sites: [`${name.toLowerCase()}.com`], packages: [], ...more });
  const look = { space: 0, sprite: 5, badge: '🔑' };

  it('moves everyone in with one save, with places, websites, installed apps and details', () => {
    const { bridge, state, doc } = phone();
    const session = open(bridge);
    const list = [{ found: found('Shop', 'made-up', { memo: 'PIN is fictional', packages: ['example.test.app', 'not.installed'] }), look: { ...look, space: 1 } },
      { found: found('Mail'), look }, { found: { ...found('Door code'), sites: [], note: true }, look }];
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.bring(list, [{ name: 'Library', theme: 8 }])).toBe(true);
    expect(bridge.saveVault.mock.calls.length).toBe(saves + 1);
    const people = session.friends.filter((person) => !person.empty);
    expect(people.map(({ name, space, note }) => [name, space, !!note])).toEqual([['Shop', 1, false], ['Mail', 0, false], ['Door code', 0, true]]);
    expect(session.fillsIn(people[0]!.id)).toEqual({ portrait: '', apps: [app], sites: ['shop.com'] });
    expect(session.about(people[0]!.id).memo).toBe(true);
    // Newcomers are easier to spot without free characters around them.
    expect(session.friends.filter((person) => person.empty && person.space === 1)).toEqual([]);
    expect(new Set(doc().friends.map(({ id }: { id: number }) => id)).size).toBe(doc().friends.length);
    session.clear();
    expect(open(bridge, state.stored).reveal(people[1]!.id)).toMatchObject({ status: 'visible', value: 'made-up' });
  });

  it('brings in nobody when one of them is broken or the save fails', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    const before = state.stored;
    expect(session.bring([{ found: found('Shop'), look }, { found: found('Mail', ' '), look }])).toBe(false);
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.bring([{ found: found('Shop'), look }])).toBe(false);
    expect(state.stored).toBe(before);
    expect(session.friends.some((person) => person.name === 'Shop')).toBe(false);
  });

  it('knows who is already here, and replaces a password only when told to', () => {
    const session = open(phone().bridge);
    expect(session.bring([{ found: found('Shop'), look }])).toBe(true);
    const hidden = session.nextResidentId;
    session.add(hidden, { password: 'hidden one', question: 'Fruit?', answer: 'Mango' }, { ...friend, id: hidden, name: 'Secret', identity: 'ana@example.com' });
    const list = [found('Shop'), found('Shop', 'newer'), found('Mail'), found('Mail'), { ...found('Secret', 'guess'), sites: [] }];
    const id = session.friends.find((person) => person.name === 'Shop')!.id;
    expect(session.compare(list)).toEqual([{ kind: 'here', id }, { kind: 'changed', id, like: 'sure' }, { kind: 'new' }, { kind: 'twice', of: 2 },
      { kind: 'here', id: hidden, asks: true }]);
    expect(session.bring([{ found: list[1]!, look, replaces: id }])).toBe(true);
    expect(session.reveal(id)).toMatchObject({ value: 'newer' });
    expect(session.about(id).old).toBe(1);
    expect(session.bring([{ found: list[4]!, look, replaces: hidden }])).toBe(false);
  });

  it('takes 2,000 logins in at once', () => {
    const session = open(phone().bridge);
    expect(session.bring(Array.from({ length: 2000 }, (_, i) => ({ found: found('Shop' + i), look })))).toBe(true);
    expect(session.friends.filter((person) => !person.empty)).toHaveLength(2000);
  });

  it('never mixes up two websites with one name, and asks once about one login with several passwords', () => {
    const session = open(phone().bridge);
    const site = (name: string, address: string, password: string) => found(name, password, { sites: [address] });
    session.bring([{ found: site('Portal', 'school.edu', 'school-pw'), look }]);
    const school = session.friends.find(({ name }) => name === 'Portal')!.id;
    expect(session.compare([site('Portal', 'library.org', 'library-pw'), found('Shop', 'one'), found('Shop', 'two'), found('Shop', 'two'),
      site('Portal', 'school.edu', 'newer'), site('Portal', 'school.edu', 'newest')])).toEqual([
      { kind: 'new' }, { kind: 'new' }, { kind: 'also', of: 1, like: 'sure' }, { kind: 'twice', of: 2 },
      { kind: 'changed', id: school, like: 'sure' }, { kind: 'also', of: 4, like: 'sure' }]);
    // The password not chosen waits under Earlier passwords.
    expect(session.bring([{ found: found('Shop', 'two'), look, earlier: ['one'] }, { found: site('Portal', 'school.edu', 'newest'), look, replaces: school, earlier: ['newer'] }])).toBe(true);
    const shop = session.friends.find(({ name }) => name === 'Shop')!.id;
    expect(session.extras(shop)!.oldPasswords.map(({ value }) => value)).toEqual(['one']);
    expect(session.extras(school)!.oldPasswords.map(({ value }) => value)).toEqual(['school-pw', 'newer']);
  });

  it('never makes one login of two websites, even when a third one fits both', () => {
    const portal = (sites: string[], password: string) => found('Portal', password, { identity: 'sam', sites });
    const files = [portal([], 'a'), portal(['school.edu'], 'b'), portal(['library.org'], 'c')];
    const session = open(phone().bridge);
    expect(session.compare(files)).toEqual([{ kind: 'new' }, { kind: 'also', of: 0, like: 'maybe' }, { kind: 'new' }]);
    session.bring([{ found: files[0]!, look }]);
    const id = session.friends.find(({ name }) => name === 'Portal')!.id;
    expect(session.compare(files.slice(1))).toEqual([{ kind: 'changed', id, like: 'maybe' }, { kind: 'new' }]);
    expect(session.compare([portal(['school.edu'], 'a'), portal(['library.org'], 'a')])).toEqual([{ kind: 'here', id, extra: true }, { kind: 'new' }]);
  });

  it('keeps every password when a list has more than one login can remember', () => {
    const session = open(phone().bridge);
    const wifi = Array.from({ length: 8 }, (_, i) => found('Wi-Fi', `made-up-${i}`, { identity: 'No username', sites: [] }));
    // Nothing to ask when they are all new.
    const rows = gather(wifi, session.compare(wifi));
    expect(questionsIn(rows)).toEqual([]);
    expect(rows.map(({ match }) => match.kind)).toEqual(wifi.map(() => 'new'));
    // With one here already, it can stay as it is or they all move in next to it.
    session.bring([{ found: found('Wi-Fi', 'here', { identity: 'No username', sites: [] }), look }]);
    const [question, ...rest] = questionsIn(gather(wifi, session.compare(wifi)));
    expect(rest).toEqual([]);
    expect(question!.crowded).toBe(true);
    expect(firstAnswer(question!)).toBe('here');
    for (const answer of ['all', 0] as const)
      expect(answerFor(question!, answer).map(({ found: { password } }) => password)).toEqual(wifi.map(({ password }) => password));
  });

  it('never loses a password from any list, or says who stayed behind', () => {
    let seed = 7;
    const next = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const one = <T,>(list: T[]) => list[next(list.length)]!;
    const some = (n: number) => Array.from({ length: n }, () => found(one(['Portal', 'Shop']), `pw-${next(9)}`, {
      identity: one(['ana', 'sam', 'No username']), sites: one([[], ['a.com'], ['b.com'], ['a.com', 'c.com']]), memo: one(['', 'PIN 1', 'PIN 2']) }));
    for (let round = 0; round < 150; round++) {
      const session = open(phone().bridge);
      session.bring(some(next(3)).map((item) => ({ found: item, look })));
      const list = some(1 + next(14)), rows = gather(list, session.compare(list)), questions = questionsIn(rows);
      const asked = new Set(questions.map((question) => question.rows[0]!.i));
      const ticked = new Set(rows.filter(({ match, i }) => (match.kind === 'new' && !asked.has(i)) || (match.kind === 'here' && match.extra)).map(({ i }) => i));
      const answers = new Map(questions.map((question) => [question.rows[0]!.i, one([firstAnswer(question), 'all' as const, question.rows.at(-1)!.i])]));
      const chosen = [...rows.filter(({ i }) => ticked.has(i)).map(({ found: item, match }) => ({ found: item, ...(match.kind === 'here' ? { replaces: match.id } : {}) })),
        ...questions.flatMap((question) => answerFor(question, answers.get(question.rows[0]!.i)!))];
      const behind = leftBehind({ rows, skipped: [], ticked, questions, answers });
      if (chosen.length) expect(session.bring(chosen.map((item) => ({ ...item, look })))).toBe(true);
      const people = session.friends.filter(({ empty, note }) => !empty && !note);
      for (const item of list) {
        const home = people.some(({ id, identity }) => identity === item.identity
          && [session.reveal(id), ...session.extras(id)!.oldPasswords].some((saved) => 'value' in saved && saved.value === item.password)
          && (session.extras(id)!.memo ?? '').includes(item.memo));
        if (!home && !behind.length) throw new Error(JSON.stringify({ round, item, list, rows: rows.map(({ match }) => match), answers: [...answers], people: people.map(({ id, name, identity }) => [name, identity, session.reveal(id), session.extras(id)]) }));
      }
      // Two websites that share nothing never end up in one login.
      for (const { id } of people) expect(['a.com', 'b.com'].every((site) => session.placesOf(id).includes(site))).toBe(false);
    }
  });

  it('learns a website and details from a login that is here already', () => {
    const session = open(phone().bridge);
    session.bring([{ found: found('Shop', 'made-up', { sites: [], memo: 'PIN 1' }), look }]);
    const id = session.friends.find(({ name }) => name === 'Shop')!.id;
    const more = found('Shop', 'made-up', { sites: ['shop.com'], memo: 'recovery words' });
    expect(session.compare([more, found('Shop', 'made-up', { sites: [], memo: 'PIN 1' })])).toEqual([{ kind: 'here', id, extra: true }, { kind: 'here', id }]);
    expect(session.bring([{ found: more, look, replaces: id }])).toBe(true);
    expect(session.extras(id)).toMatchObject({ memo: 'PIN 1\n\nrecovery words', oldPasswords: [] });
    expect(session.placesOf(id)).toEqual(['shop.com']);
    expect(session.compare([more])).toEqual([{ kind: 'here', id }]);
    expect(session.hasRoom(id, 'x'.repeat(9_999))).toBe(false);
    // Listed twice in one file: one login that knows both.
    const twice = [found('Mail', 'pw', { sites: ['mail.com'], memo: 'one' }), found('Mail', 'pw', { sites: ['mail.com'], memo: 'two' })];
    expect(gather(twice, session.compare(twice))[0]!.found.memo).toBe('one\n\ntwo');
  });

  it('asks about a login typed twice, and never tells on one behind a secret question', () => {
    const session = open(phone().bridge);
    const id = session.nextResidentId;
    session.add(id, { password: 'made-up', memo: 'PIN 1' }, { ...friend, id, name: 'Netflix', identity: 'ana' });
    const typed = { name: 'netflix ', identity: 'Ana', sites: [], packages: [] };
    expect(session.twin(typed, { password: 'made-up' })).toMatchObject({ friend: { id }, like: 'maybe', asks: false, same: true });
    expect(session.twin({ ...typed, identity: 'ben' })).toBeUndefined();
    expect(session.twinOf(id)).toBeUndefined();
    expect(session.updateFrom(id, 'newer', 'PIN 2')).toBe(true);
    expect(session.extras(id)).toMatchObject({ memo: 'PIN 1\n\nPIN 2', oldPasswords: [{ value: 'made-up' }] });
    session.deleteResident(id);
    expect(session.twin(typed)?.friend.deletedAt).toBeTruthy();
    expect(session.compare([found('Netflix', 'x', { identity: 'ana', sites: [] })])).toEqual([{ kind: 'new', left: true }]);
    session.restore([id]);
    session.addQuestion(id, 'Fruit?', 'Mango');
    expect(session.twin(typed, { password: 'newer' })).toEqual({ friend: expect.objectContaining({ id }), like: 'maybe', asks: true });
    expect(session.updateFrom(id, 'sneaky')).toBe(false);
  });

  it('makes twins one in a single save, and keeps everything they knew', () => {
    const { bridge, doc } = phone();
    const session = open(bridge);
    session.bring([{ found: found('Shop', 'right', { memo: 'one' }), look }, { found: found('Shop', 'older', { memo: 'two', sites: ['shop.ph'] }), look }]);
    const [a, b] = session.friends.filter(({ empty }) => !empty).map(({ id }) => id) as [number, number];
    session.addApp(b, app);
    expect(session.join([a, b], 99)).toBe(false);
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.join([a, b], a)).toBe(false);
    expect(session.friends.filter(({ empty }) => !empty)).toHaveLength(2);
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.join([a, b], a)).toBe(true);
    expect(bridge.saveVault).toHaveBeenCalledTimes(saves + 1);
    expect(session.fillsIn(a)).toMatchObject({ sites: ['shop.com', 'shop.ph'], apps: [app] });
    expect(session.extras(a)).toMatchObject({ memo: 'one\n\ntwo', oldPasswords: [{ value: 'older' }] });
    expect(session.reveal(a)).toMatchObject({ value: 'right' });
    expect(session.deleted.map(({ id }) => id)).toEqual([b]);
    expect(doc().friends.find(({ id }: { id: number }) => id === b).deletedAt).toBeTruthy();
    // A login that asks a question is never joined without its answer.
    session.restore([b]);
    session.addQuestion(b, 'Fruit?', 'Mango');
    expect(session.join([a, b], a)).toBe(false);
  });

  it('never asks again about logins someone said are different', () => {
    const { bridge, doc, state } = phone();
    let session = open(bridge);
    const plain = (password: string) => found('Shop', password, { sites: [] });
    const people = () => session.friends.filter(({ empty }) => !empty).map(({ id }) => id);
    session.bring([{ found: plain('one'), look }, { found: plain('two'), look }]);
    const [a, b] = people() as [number, number];
    expect(doc().apart).toBeUndefined();
    expect(session.checkup().twins).toEqual([[a, b]]);
    expect(session.twinOf(a)?.friend.id).toBe(b);
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.tellApart([a, b])).toBe(false);
    expect(session.checkup().twins).toHaveLength(1);
    expect(session.tellApart([a, b])).toBe(true);
    // It is still known after locking and opening again.
    session.clear();
    session = open(bridge, state.stored);
    expect(session.checkup().twins).toEqual([]);
    expect(session.twinOf(a)).toBeUndefined();
    // Typing the same login once more is still a question, and "Keep both" answers it for everyone who looks alike.
    const c = session.nextResidentId, typed = { name: 'Shop', identity: session.friends.find(({ id }) => id === a)!.identity };
    expect(session.twin({ ...typed, sites: [], packages: [] })).toBeTruthy();
    expect(session.add(c, { password: 'three', different: true }, { ...friend, ...typed, id: c })).toBe(true);
    expect(session.checkup().twins).toEqual([]);
    // Without that answer the check-up still notices.
    expect(session.add(c + 1, { password: 'four' }, { ...friend, ...typed, id: c + 1 })).toBe(true);
    expect(session.checkup().twins).toHaveLength(1);
    // Made one with a twin, it stays apart from the others. Gone for good, it is forgotten.
    expect(session.join([c, c + 1], c + 1)).toBe(true);
    expect(session.checkup().twins).toEqual([]);
    session.deleteForever([c]);
    session.deleteResidents([a, b]);
    session.deleteForever([a, b]);
    expect(doc().apart).toBeUndefined();
    expect(session.tellApart([c + 1, 9999])).toBe(false);
  });

  it('stays quick when a long list is full of different logins', () => {
    const session = open(phone().bridge);
    const list = Array.from({ length: 1000 }, (_, i) => [0, 1].map((n) => found(`Shop ${i}`, `pw-${i}-${n}`, { sites: [] }))).flat();
    const questions = questionsIn(gather(list, session.compare(list)));
    const start = Date.now();
    expect(session.bring(questions.flatMap((question) => answerFor(question, 'all')).map((one) => ({ ...one, look })))).toBe(true);
    expect(Date.now() - start).toBeLessThan(2000);
    expect(session.friends.filter(({ empty }) => !empty)).toHaveLength(2000);
    expect(session.checkup().twins).toEqual([]);
  });

  it('remembers an answer given while renaming, or while bringing a list in', () => {
    const session = open(phone().bridge);
    const plain = (password: string, name = 'Shop') => found(name, password, { sites: [] });
    session.bring([{ found: plain('one'), look }, { found: plain('two', 'Store'), look }]);
    const store = session.friends.find(({ name }) => name === 'Store')!.id;
    expect(session.edit(store, { name: 'Shop', different: true })).toBe(true);
    expect(session.checkup().twins).toEqual([]);
    const rows = gather([plain('three'), plain('four')], session.compare([plain('three'), plain('four')]));
    const [question] = questionsIn(rows);
    expect(session.bring(answerFor(question!, 'all').map((one) => ({ ...one, look })))).toBe(true);
    expect(session.friends.filter(({ name }) => name === 'Shop')).toHaveLength(4);
    expect(session.checkup().twins).toEqual([]);
  });

  it('leaves logins behind a secret question out of the check-up', () => {
    const session = open(phone().bridge);
    const id = session.nextResidentId;
    expect(session.add(id, { password: 'same same', question: 'Fruit?', answer: 'Mango' }, { ...friend, id })).toBe(true);
    expect(session.add(id + 1, { password: 'same same' }, { ...friend, id: id + 1, name: 'Other' })).toBe(true);
    expect(session.checkup()).toMatchObject({ reused: [], checked: 1 });
  });
});

describe('whose Harpoc it is', () => {
  it('starts today for a new Harpoc, and remembers a name', () => {
    const before = Date.now();
    const { bridge, state, doc } = phone();
    const session = open(bridge);
    const { since } = session.owner!;
    expect(since).toBeGreaterThanOrEqual(before);
    expect(doc().owner).toEqual({ since });
    expect(session.setName('  Alex \n Reyes ')).toBe(true);
    expect(doc().owner).toEqual({ since, name: 'Alex Reyes' });
    expect(open(bridge, state.stored).owner).toEqual({ since, name: 'Alex Reyes' });
    // The same name again saves nothing, and an empty one takes it off.
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.setName('Alex Reyes')).toBe(true);
    expect(bridge.saveVault).toHaveBeenCalledTimes(saves);
    expect(session.setName(' ')).toBe(true);
    expect(doc().owner).toEqual({ since });
    expect(session.setName('x'.repeat(41))).toBe(false);
  });

  it('writes nothing when an older Harpoc is opened, and joins the next save', () => {
    const { bridge, state, doc } = phone();
    const first = open(bridge);
    first.add(0, { password: 'fixture' }, friend);
    const old = doc();
    delete old.owner;
    state.stored = JSON.stringify(old);
    const saves = bridge.saveVault.mock.calls.length;
    const session = open(bridge, state.stored);
    expect(bridge.saveVault).toHaveBeenCalledTimes(saves);
    const { since } = session.owner!;
    expect(session.changePassword(0, 'next')).toBe(true);
    expect(doc().owner).toEqual({ since });
  });

  it('keeps the name when a backup knows none, takes the one it knows, and forgets it when locked', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.setName('Sam');
    outside(state, (doc) => { delete doc.owner; });
    expect(session.refresh()).toBe(true);
    expect(session.owner?.name).toBe('Sam');
    outside(state, (doc) => { doc.owner = { since: 5, name: 'Robin' }; });
    expect(session.refresh()).toBe(true);
    expect(session.owner).toEqual({ since: 5, name: 'Robin' });
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.setName('Kim')).toBe(false);
    expect(session.owner?.name).toBe('Robin');
    session.clear();
    expect(session.owner).toBeUndefined();
    expect(session.setName('Sam')).toBe(false);
  });
});
