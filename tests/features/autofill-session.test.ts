import { describe, expect, it, jest } from '@jest/globals';
import { company } from '../../src/features/pocket/activities';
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
    expect(session.friends).toHaveLength(company(14));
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
    expect(session.friends.map(({ id }) => id)).toEqual(Array.from({ length: company(14) - 2 }, (_, i) => i + 2));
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
    expect(later.nextResidentId).toBe(company(14));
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
    expect(session.addEmptyResidents(1, 101)).toBe(false);
    expect(session.addEmptyResidents(1, 4)).toBe(true);
    expect(session.friends.filter((person) => person.space === 1)).toHaveLength(company(13) + 4);
    session.add(0, { password: 'test password' }, friend);
    const initial = session.friends;
    expect(session.deleteResidents([0, 200])).toBe(false);
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.deleteResidents([0, 1, 2])).toBe(false);
    expect(session.friends).toEqual(initial);
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.deleteResidents([0, 1, 2])).toBe(true);
    expect(bridge.saveVault).toHaveBeenCalledTimes(saves + 1);
    expect(open(bridge, state.stored).friends).toEqual(initial.filter(({ id }) => id > 2));
  });

  it('renames and deletes a place while keeping its logins, and remaps later places', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.createRoom({ name: 'Office', theme: 13 });
    session.createRoom({ name: 'Library', theme: 8 });
    expect(session.renameRoom(0, 'My Home')).toBe(true);
    expect(session.renameRoom(1, 'my home')).toBe(false);
    const office = company(14), library = office + company(13);
    expect(session.add(office, { password: 'keep me' }, { ...friend, id: office, space: 1, originRoom: 1, originSprite: 99 })).toBe(true);
    expect(session.addApp(office, app)).toBe(true);
    expect(session.replaceFriend({ ...session.friends.find((f) => f.id === library)!, originRoom: 2 })).toBe(true);
    expect(session.deleteRoom(0)).toBe(false);
    expect(session.deleteRoom(1)).toBe(true);
    const reopened = open(bridge, state.stored);
    expect(reopened.rooms).toEqual([{ name: 'My Home', theme: 14 }, { name: 'Library', theme: 8 }]);
    // The free characters of the deleted place left with it.
    expect(reopened.friends).toHaveLength(company(14) + 1 + company(8));
    expect(reopened.friends.find((f) => f.id === office)).toMatchObject({ space: 0 });
    expect(reopened.friends.find((f) => f.id === office)?.originRoom).toBeUndefined();
    expect(reopened.friends.find((f) => f.id === library)).toMatchObject({ space: 1, originRoom: 1 });
    expect(reopened.reveal(office)).toEqual({ status: 'visible', value: 'keep me' });
    expect(reopened.fillsIn(office)?.apps).toEqual([app]);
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
    expect(session.friends.filter((person) => person.empty && person.space === 1)).toHaveLength(company(8));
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
    expect(session.compare(list)).toEqual([{ kind: 'here' }, { kind: 'changed', id }, { kind: 'new' }, { kind: 'twice' }, { kind: 'here' }]);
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

  it('leaves logins behind a secret question out of the check-up', () => {
    const session = open(phone().bridge);
    const id = session.nextResidentId;
    expect(session.add(id, { password: 'same same', question: 'Fruit?', answer: 'Mango' }, { ...friend, id })).toBe(true);
    expect(session.add(id + 1, { password: 'same same' }, { ...friend, id: id + 1 })).toBe(true);
    expect(session.checkup()).toMatchObject({ reused: [], checked: 1 });
  });
});
