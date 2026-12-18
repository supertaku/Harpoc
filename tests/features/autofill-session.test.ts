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
