import { describe, it, expect } from '@jest/globals';
import { SymbolLock } from '../../src/features/demo/symbolLock';

describe('Evaluation symbol lock', () => {
  const code = [4, 1, 1, 3];
  function enter(lock: SymbolLock, sequence = code, now = 100) {
    return sequence.map((s) => lock.press(s, now)).pop();
  }
  it('asks for confirmation, cancels incomplete setup and forgets codes on restart', () => {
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
