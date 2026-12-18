import { describe, it, expect } from '@jest/globals';
import { SymbolLock, readLock } from '../../src/features/demo/symbolLock';

describe('Evaluation symbol lock', () => {
  const code = [4, 1, 1, 3];
  function enter(lock: SymbolLock, sequence = code, now = 100) {
    return sequence.map((s) => lock.press(s, now)).pop();
  }
  it('asks for confirmation, cancels incomplete setup and leaves a new setup unconfigured', () => {
    const lock = new SymbolLock();
    expect(enter(lock)).toBe('confirm');
    lock.cancel();
    expect(lock.mode).toBe('choose');
    expect(enter(lock)).toBe('confirm');
    expect(enter(lock, [4, 1, 1, 0])).toBe('retry');
    expect(lock.mode).toBe('choose');
    expect(enter(lock)).toBe('confirm');
    expect(enter(lock)).toBe('open');
    expect(lock.mode).toBe('enter');
    expect(new SymbolLock().mode).toBe('choose');
  });
  it('restores the confirmed method, failures and cooldown across cold launches', () => {
    let data: string | null = null;
    const store = {
      read: () => data,
      write: (value: string) => {
        data = value;
      },
    };
    expect(readLock(store).method).toBe('device');
    const lock = new SymbolLock(store);
    enter(lock);
    expect(data).toBeNull();
    enter(lock);
    expect(readLock(store).method).toBe('symbols');
    const restore = () => readLock(store).lock!;
    expect(restore().mode).toBe('enter');
    for (let i = 0; i < 3; i++) expect(enter(restore(), [0, 0, 0, 0])).toBe(i === 2 ? 'blocked' : 'retry');
    expect(enter(restore(), code, 60099)).toBe('blocked');
    expect(enter(restore(), code, 60100)).toBe('open');
    expect(restore().seconds(200)).toBe(0);
    store.write('biometrics');
    expect(readLock(store).method).toBe('biometrics');
    store.write('{}');
    expect(() => readLock(store)).toThrow();
  });
  it('does not open if writing the confirmed lock fails', () => {
    const lock = new SymbolLock({
      read: () => null,
      write: () => {
        throw Error('failed');
      },
    });
    enter(lock);
    expect(() => enter(lock)).toThrow();
    lock.cancel();
    expect(lock.mode).toBe('choose');
  });
  it('clears partial attempts on background, keeps a confirmed code and supports undo', () => {
    const lock = new SymbolLock();
    enter(lock);
    enter(lock);
    enter(lock, [5, 0]);
    lock.cancel();
    expect(lock.count).toBe(0);
    expect(lock.mode).toBe('enter');
    enter(lock, [4, 5]);
    lock.undo();
    expect(enter(lock, [1, 1, 3])).toBe('open');
    expect(lock.count).toBe(0);
  });
  it('preserves a minute cooldown across closing and reopening the pad', () => {
    const lock = new SymbolLock();
    enter(lock);
    enter(lock);
    for (let i = 0; i < 3; i++) expect(enter(lock, [2, 2, 2, 2])).toBe(i === 2 ? 'blocked' : 'retry');
    lock.cancel();
    expect(lock.seconds(100)).toBe(60);
    expect(enter(lock, code, 60099)).toBe('blocked');
    expect(lock.count).toBe(0);
    expect(enter(lock, code, 60100)).toBe('open');
  });
});
