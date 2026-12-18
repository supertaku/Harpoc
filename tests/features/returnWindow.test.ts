import { describe, it, expect } from '@jest/globals';
import { ReturnWindow } from '../../src/features/demo/returnWindow';

describe('app switching', () => {
  it('keeps a short visit and starts a fresh window after returning', () => {
    const gate = new ReturnWindow();
    expect(gate.resume(0)).toBe(true);
    gate.leave(10);
    expect(gate.resume(300009)).toBe(true);
    gate.leave(310000);
    expect(gate.resume(609999)).toBe(true);
  });

  it('locks at five minutes even when timers were suspended or background repeats', () => {
    const gate = new ReturnWindow();
    gate.leave(0);
    gate.leave(150000);
    expect(gate.resume(300000)).toBe(false);
    gate.leave(400000);
    expect(gate.resume(9999999)).toBe(false);
  });

  it('fails closed if the device clock moves backwards', () => {
    const gate = new ReturnWindow();
    gate.leave(321);
    expect(gate.resume(123)).toBe(false);
  });
});
