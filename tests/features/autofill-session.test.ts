import { describe, expect, it, jest } from '@jest/globals';
import { DemoSession } from '../../src/features/demo/session';
import type { AutofillBridge } from '../../src/features/demo/autofill';

const app = { packageName: 'example.test.app', label: 'Example', signers: 'certificate' };

function bridge() {
  return {
    beginAutofillSession: jest.fn(() => 'unlocked'),
    endAutofillSession: jest.fn<AutofillBridge['endAutofillSession']>(),
    setAutofillBackground: jest.fn<AutofillBridge['setAutofillBackground']>(),
    listAutofillApps: jest.fn(() => [app]),
    bindAutofillLogin: jest.fn<AutofillBridge['bindAutofillLogin']>(() => true),
    unbindAutofillLogin: jest.fn<AutofillBridge['unbindAutofillLogin']>(),
    openAutofillSettings: jest.fn(() => true),
  };
}

describe('session autofill binding', () => {
  it('exports only the explicitly bound login during an active session', () => {
    const native = bridge();
    const session = new DemoSession([0, 1], native);
    expect(session.bindAutofill(0, 'Resident', 'piko@example.com', app)).toBe(false);
    expect(native.bindAutofillLogin).not.toHaveBeenCalled();
    session.activateAutofill();
    expect(native.bindAutofillLogin).not.toHaveBeenCalled();
    expect(session.autofillApps()).toEqual([app]);
    expect(session.bindAutofill(0, 'Resident', 'piko@example.com', app)).toBe(true);
    expect(native.bindAutofillLogin).toHaveBeenCalledTimes(1);
    expect(native.bindAutofillLogin).toHaveBeenCalledWith(
      'unlocked',
      0,
      app.packageName,
      app.signers,
      'Resident',
      'piko@example.com',
      'Sample-1-Mango!',
      '',
    );
    expect(session.autofillBinding(0)).toEqual(app);
    expect(session.autofillBinding(1)).toBeUndefined();
  });

  it('excludes notes, question-protected records and failed app bindings', () => {
    const native = bridge();
    const session = new DemoSession([0], native);
    session.activateAutofill();
    session.addNote(1, 'Private note');
    session.add(2, { password: 'Secret', question: 'Fruit?', answer: 'Mango' });
    expect(session.bindAutofill(1, 'Note', 'piko@example.com', app)).toBe(false);
    expect(session.bindAutofill(2, 'Guarded', 'piko@example.com', app)).toBe(false);
    expect(session.bindAutofill(3, 'Missing', 'piko@example.com', app)).toBe(false);
    expect(native.bindAutofillLogin).not.toHaveBeenCalled();
    native.bindAutofillLogin.mockReturnValueOnce(false);
    expect(session.bindAutofill(0, 'Resident', 'piko@example.com', app)).toBe(false);
    expect(session.autofillBinding(0)).toBeUndefined();
  });

  it('removes bindings on unlink and ends the native session on lock', () => {
    const native = bridge();
    const session = new DemoSession([0, 1], native);
    session.activateAutofill();
    session.bindAutofill(0, 'Resident', 'piko@example.com', app);
    session.bindAutofill(1, 'Other', 'piko@example.com', app);
    session.unbindAutofill(0);
    expect(native.unbindAutofillLogin).toHaveBeenCalledWith('unlocked', 0);
    expect(session.autofillBinding(0)).toBeUndefined();
    session.setAutofillBackground(true);
    session.setAutofillBackground(false);
    expect(native.setAutofillBackground.mock.calls).toEqual([
      ['unlocked', true],
      ['unlocked', false],
    ]);
    session.clear();
    expect(native.endAutofillSession).toHaveBeenCalledWith('unlocked');
    expect(session.autofillBinding(1)).toBeUndefined();
    expect(session.bindAutofill(1, 'Other', 'piko@example.com', app)).toBe(false);
    expect(session.autofillAvailable).toBe(false);
    expect(session.add(1, { password: 'Late entry' })).toBe(false);
    session.activateAutofill();
    expect(native.beginAutofillSession).toHaveBeenCalledTimes(1);
  });
});

describe('protected vault session', () => {
  function vaultBridge() {
    return {
      ...bridge(),
      vaultActive: jest.fn(() => true),
      saveVault: jest.fn<(token: string, payload: string) => boolean>(() => true),
      closeVault: jest.fn<(token: string) => void>(),
    };
  }

  const friend = {
    id: 0, name: 'Social', identity: 'example-user', badge: '📱', space: 0, sprite: 0,
  };

  it('opens one Home with empty characters, persists a login assignment and binding, and restores them after lock', () => {
    const native = vaultBridge();
    const session = DemoSession.fromVault('vault-token', '{}', native);
    expect(session.persistent).toBe(true);
    expect(session.rooms).toEqual([{ name: 'Home', theme: 14 }]);
    expect(session.friends).toHaveLength(3);
    expect(session.friends.every((person) => person.empty)).toBe(true);
    const others = session.friends.slice(1);
    expect(session.reveal(0)).toEqual({ status: 'unavailable' });
    session.activateAutofill();
    expect(native.beginAutofillSession).not.toHaveBeenCalled();
    expect(session.add(0, { password: 'test password' }, friend)).toBe(true);
    expect(session.bindAutofill(0, friend.name, friend.identity, app, 'image')).toBe(true);
    expect(native.bindAutofillLogin).not.toHaveBeenCalled();
    expect(session.changePassword(0, 'replacement')).toBe(true);
    const [, payload] = native.saveVault.mock.calls.at(-1)!;
    const document = JSON.parse(payload);
    expect(document.friends).toEqual([friend, ...others]);
    expect(document.records[0][1].value).toBe('replacement');
    expect(document.bindings).toEqual([[0, { ...app, portrait: 'image' }]]);
    session.clear();
    expect(native.closeVault).toHaveBeenCalledWith('vault-token');
    expect(session.friends).toEqual([]);
    expect(session.reveal(0)).toEqual({ status: 'unavailable' });
    const restored = DemoSession.fromVault('new-token', payload, native);
    expect(restored.friends).toEqual([friend, ...others]);
    expect(restored.reveal(0)).toEqual({ status: 'visible', value: 'replacement' });
    expect(restored.autofillBinding(0)).toEqual({ ...app, portrait: 'image' });
    expect(restored.deleteResident(0)).toBe(true);
    const [, deletedPayload] = native.saveVault.mock.calls.at(-1)!;
    const reopened = DemoSession.fromVault('later-token', deletedPayload, native);
    expect(reopened.friends).toEqual(others);
    expect(reopened.nextResidentId).toBe(3);
    expect(reopened.autofillBinding(0)).toBeUndefined();
  });

  it('restores a login if its cosmetic seed is missing, while still rejecting a malformed account', () => {
    const native = vaultBridge();
    const session = DemoSession.fromVault('init', '{}', native);
    expect(session.add(0, { password: 'fixture-only' }, friend)).toBe(true);
    const doc = JSON.parse(native.saveVault.mock.calls.at(-1)![1]);
    delete doc.friends[0].sprite;
    doc.friends[1].sprite = 4294967295;
    const reopened = DemoSession.fromVault('reopen', JSON.stringify(doc), native);
    expect(reopened.reveal(0)).toEqual({ status: 'visible', value: 'fixture-only' });
    expect(reopened.friends.map((item) => item.sprite).slice(0, 2)).toEqual([10000, 10001]);
    doc.friends[0].id = -1;
    expect(() => DemoSession.fromVault('invalid', JSON.stringify(doc), native)).toThrow();
  });

  it('rolls back failed saves and rejects binding to a changed app signer', () => {
    const native = vaultBridge();
    const session = DemoSession.fromVault('vault-token', '{}', native);
    const initial = session.friends;
    native.saveVault.mockReturnValueOnce(false);
    expect(session.add(0, { password: 'test password' }, friend)).toBe(false);
    expect(session.friends).toEqual(initial);
    expect(session.nextResidentId).toBe(3);
    expect(session.add(0, { password: 'test password' }, friend)).toBe(true);
    expect(session.bindAutofill(0, friend.name, friend.identity, { ...app, signers: 'wrong' })).toBe(false);
    native.saveVault.mockReturnValueOnce(false);
    expect(session.changePassword(0, 'rejected')).toBe(false);
    expect(session.reveal(0)).toEqual({ status: 'visible', value: 'test password' });
    native.vaultActive.mockReturnValue(false);
    expect(session.reveal(0)).toEqual({ status: 'unavailable' });
    expect(session.deleteResident(0)).toBe(false);
  });

  it('fails closed when a question attempt cannot be saved', () => {
    const native = vaultBridge();
    const session = DemoSession.fromVault('vault-token', '{}', native);
    expect(session.add(0, { password: 'test password', question: 'Q?', answer: 'A' }, friend)).toBe(true);
    native.saveVault.mockReturnValueOnce(false);
    expect(session.reveal(0, 'wrong')).toEqual({ status: 'error' });
    expect(session.active).toBe(false);
    expect(session.reveal(0, 'A')).toEqual({ status: 'unavailable' });
  });

  it('persists blank populations, deletes a selected group atomically, and leaves other rooms intact', () => {
    const native = vaultBridge();
    const session = DemoSession.fromVault('vault-token', '{}', native);
    expect(session.createRoom({ name: 'Office', theme: 13 })).toBe(true);
    expect(session.addEmptyResidents(1, 0)).toBe(false);
    expect(session.addEmptyResidents(1, 101)).toBe(false);
    expect(session.addEmptyResidents(1, 4)).toBe(true);
    expect(session.friends.filter((person) => person.space === 1)).toHaveLength(7);
    expect(session.add(0, { password: 'test password' }, friend)).toBe(true);
    expect(session.bindAutofill(0, friend.name, friend.identity, app)).toBe(true);
    expect(session.addNote(1, 'test note', undefined, undefined, {
      id: 1, name: 'Private note', identity: 'Private note', badge: '✉', note: true, space: 0, sprite: 1,
    })).toBe(true);
    const initial = session.friends;
    expect(session.deleteResidents([0, 200])).toBe(false);
    native.saveVault.mockReturnValueOnce(false);
    expect(session.deleteResidents([0, 1, 2])).toBe(false);
    expect(session.friends).toEqual(initial);
    expect(session.reveal(0)).toEqual({ status: 'visible', value: 'test password' });
    expect(session.reveal(1)).toEqual({ status: 'visible', value: 'test note' });
    const saves = native.saveVault.mock.calls.length;
    expect(session.deleteResidents([0, 1, 2])).toBe(true);
    expect(native.saveVault).toHaveBeenCalledTimes(saves + 1);
    const [, payload] = native.saveVault.mock.calls.at(-1)!;
    const reopened = DemoSession.fromVault('new-token', payload, native);
    expect(reopened.friends).toEqual(initial.filter((person) => person.space === 1));
    expect(reopened.reveal(0)).toEqual({ status: 'unavailable' });
    expect(reopened.reveal(1)).toEqual({ status: 'unavailable' });
    expect(reopened.autofillBinding(0)).toBeUndefined();
  });

  it('renames and deletes a created room while preserving resident records and remapping later rooms', () => {
    const native = vaultBridge();
    const session = DemoSession.fromVault('vault-token', '{}', native);
    expect(session.createRoom({ name: 'Office', theme: 13 })).toBe(true);
    expect(session.createRoom({ name: 'Library', theme: 8 })).toBe(true);
    expect(session.renameRoom(0, 'My Home')).toBe(true);
    expect(session.renameRoom(1, 'Studio')).toBe(true);
    expect(session.renameRoom(1, 'my home')).toBe(false);
    const person = { ...friend, id: 3, space: 1, originRoom: 1, originSprite: 99 };
    expect(session.add(3, { password: 'preserve me' }, person)).toBe(true);
    expect(session.bindAutofill(3, person.name, person.identity, app)).toBe(true);
    expect(session.replaceFriend({ ...session.friends.find((f) => f.id === 6)!, originRoom: 2 })).toBe(true);
    expect(session.deleteRoom(0)).toBe(false);
    native.saveVault.mockReturnValueOnce(false);
    expect(session.deleteRoom(1)).toBe(false);
    expect(session.rooms).toHaveLength(3);
    expect(session.deleteRoom(1)).toBe(true);
    const [, payload] = native.saveVault.mock.calls.at(-1)!;
    const reopened = DemoSession.fromVault('new-token', payload, native);
    expect(reopened.rooms).toEqual([{ name: 'My Home', theme: 14 }, { name: 'Library', theme: 8 }]);
    expect(reopened.friends.find((f) => f.id === 3)).toMatchObject({ id: 3, space: 0 });
    expect(reopened.friends.find((f) => f.id === 3)?.originRoom).toBeUndefined();
    expect(reopened.friends.find((f) => f.id === 6)).toMatchObject({ id: 6, space: 1, originRoom: 1 });
    expect(reopened.reveal(3)).toEqual({ status: 'visible', value: 'preserve me' });
    expect(reopened.autofillBinding(3)).toEqual({ ...app, portrait: '' });
    expect(reopened.createRoom({ name: 'Office again', theme: 13 })).toBe(true);
  });
});
