import { describe, expect, it, jest } from '@jest/globals';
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
    const visit = new DemoSession([0]);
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
  it('starts with one Home and three free characters, and restores everything after locking', () => {
    const { bridge, state, doc } = phone();
    const session = open(bridge);
    expect(session.persistent).toBe(true);
    expect(session.rooms).toEqual([{ name: 'Home', theme: 14 }]);
    expect(session.friends).toHaveLength(3);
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
    expect(session.add(1, { password: 'Late entry' })).toBe(false);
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
    expect(session.friends.map(({ id }) => id)).toEqual([2]);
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
    expect(later.nextResidentId).toBe(3);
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
    expect(JSON.parse(state.stored)).toMatchObject({ friends: [{ name: 'Renamed elsewhere' }, {}, {}] });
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
    expect(session.friends.filter((person) => person.space === 1)).toHaveLength(7);
    session.add(0, { password: 'test password' }, friend);
    const initial = session.friends;
    expect(session.deleteResidents([0, 200])).toBe(false);
    bridge.saveVault.mockReturnValueOnce('failed');
    expect(session.deleteResidents([0, 1, 2])).toBe(false);
    expect(session.friends).toEqual(initial);
    const saves = bridge.saveVault.mock.calls.length;
    expect(session.deleteResidents([0, 1, 2])).toBe(true);
    expect(bridge.saveVault).toHaveBeenCalledTimes(saves + 1);
    expect(open(bridge, state.stored).friends).toEqual(initial.filter((person) => person.space === 1));
  });

  it('renames and deletes a place while keeping everyone, and remaps later places', () => {
    const { bridge, state } = phone();
    const session = open(bridge);
    session.createRoom({ name: 'Office', theme: 13 });
    session.createRoom({ name: 'Library', theme: 8 });
    expect(session.renameRoom(0, 'My Home')).toBe(true);
    expect(session.renameRoom(1, 'my home')).toBe(false);
    expect(session.add(3, { password: 'keep me' }, { ...friend, id: 3, space: 1, originRoom: 1, originSprite: 99 })).toBe(true);
    expect(session.addApp(3, app)).toBe(true);
    expect(session.replaceFriend({ ...session.friends.find((f) => f.id === 6)!, originRoom: 2 })).toBe(true);
    expect(session.deleteRoom(0)).toBe(false);
    expect(session.deleteRoom(1)).toBe(true);
    const reopened = open(bridge, state.stored);
    expect(reopened.rooms).toEqual([{ name: 'My Home', theme: 14 }, { name: 'Library', theme: 8 }]);
    expect(reopened.friends.find((f) => f.id === 3)).toMatchObject({ id: 3, space: 0 });
    expect(reopened.friends.find((f) => f.id === 3)?.originRoom).toBeUndefined();
    expect(reopened.friends.find((f) => f.id === 6)).toMatchObject({ space: 1, originRoom: 1 });
    expect(reopened.reveal(3)).toEqual({ status: 'visible', value: 'keep me' });
    expect(reopened.fillsIn(3)?.apps).toEqual([app]);
  });
});
