import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

// Only the clock matters here. What Android draws comes from the same numbers.
jest.mock('react-native', () => {
  class ValueXY { value = { x: 0, y: 0 }; setValue(value: { x: number; y: number }) { this.value = value; } }
  return { Animated: { ValueXY, timing: () => ({ start: () => undefined }) }, Easing: { linear: (t: number) => t, quad: (t: number) => t * t, in: (f: unknown) => f } };
});
const { Animated } = jest.requireMock<{ Animated: { ValueXY: new () => never } }>('react-native');
const { Agent, Crowd, Player } = jest.requireActual<typeof import('../../src/features/pocket/player')>('../../src/features/pocket/player');
const { castFor, lengthOf } = jest.requireActual<typeof import('../../src/features/pocket/director')>('../../src/features/pocket/director');
import { places } from '../../src/features/pocket/maps';
import type { Friend } from '../../src/features/pocket/model';
import type { Playing } from '../../src/features/pocket/player';
import type { Step } from '../../src/features/pocket/steps';

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });
function actor() {
  const shown: Playing[] = [], agent = new Agent({ x: 0.5, y: 0.5 });
  const player = new Player(agent, new Animated.ValueXY(), (playing) => shown.push(playing));
  player.fit({ x: 0.5, y: 0.5 }, 400, 800);
  return { shown, agent, player };
}
const walk: Step[] = [{ ms: 1000, look: 'walk', to: { x: 60, y: 50 } }, { ms: 500, feeling: '👋' }, { ms: 1000, look: 'walk', to: { x: 50, y: 50 } }];

describe('Playing a list of steps', () => {
  it('walks, waits and says when it is over', () => {
    const { shown, agent, player } = actor(), done = jest.fn();
    player.play(walk, done);
    jest.advanceTimersByTime(500);
    expect(agent.point.x).toBeCloseTo(0.55);
    expect(shown.at(-1)?.step).toMatchObject({ look: 'walk', face: 'east' });
    jest.advanceTimersByTime(700);
    expect(shown.at(-1)?.step?.feeling).toBe('👋');
    jest.advanceTimersByTime(400);
    expect(shown.at(-1)?.step?.face).toBe('west');
    expect(done).not.toHaveBeenCalled();
    jest.advanceTimersByTime(900);
    expect(done).toHaveBeenCalledTimes(1);
    expect(agent.point).toEqual({ x: 0.5, y: 0.5 });
  });
  it('stops under a panel and carries on from the same moment', () => {
    const { agent, player } = actor(), done = jest.fn();
    player.play(walk, done);
    jest.advanceTimersByTime(600);
    player.hold();
    jest.advanceTimersByTime(60_000);
    expect(agent.point.x).toBeCloseTo(0.56);
    player.release();
    jest.advanceTimersByTime(399);
    expect(agent.point.x).toBeCloseTo(0.6);
    jest.advanceTimersByTime(1499);
    expect(done).not.toHaveBeenCalled();
    jest.advanceTimersByTime(10);
    expect(done).toHaveBeenCalledTimes(1);
  });
  it('waits for a panel to close before it starts something new', () => {
    const { shown, player } = actor(), done = jest.fn();
    player.hold();
    player.play([{ ms: 100 }], done);
    jest.advanceTimersByTime(1000);
    expect(shown).toHaveLength(0);
    player.release();
    jest.advanceTimersByTime(101);
    expect(done).toHaveBeenCalledTimes(1);
  });
  it('keeps a cast together, however many steps each of them has', () => {
    const one = actor(), many = actor(), ends: number[] = [];
    one.player.play([{ ms: 6000 }], () => ends.push(Date.now()));
    many.player.play(Array.from({ length: 60 }, () => ({ ms: 100 })), () => ends.push(Date.now()));
    jest.advanceTimersByTime(6100);
    expect(Math.abs(ends[0]! - ends[1]!)).toBeLessThan(5);
  });
  it('forgets the rest when it is told to stop', () => {
    const { agent, player } = actor(), done = jest.fn();
    player.play(walk, done);
    jest.advanceTimersByTime(300);
    player.halt();
    jest.advanceTimersByTime(9000);
    expect(agent.point.x).toBeCloseTo(0.53);
    expect(done).not.toHaveBeenCalled();
  });
});

describe('Giving out the parts of a scene', () => {
  const people = (count: number) => Array.from({ length: count }, (_, seat) => ({ id: 100 + seat, seat }) as Friend);
  it('gives every part to whoever sits at that spot', () => {
    for (const { scenes } of places) for (const make of scenes) {
      const scene = make(Math.random), parts = castFor(scene, people(12))!;
      expect([...parts.keys()].sort()).toEqual(Object.keys(scene.cast).map((seat) => 100 + Number(seat)).sort());
      expect(lengthOf(scene)).toBeGreaterThan(4000);
      expect(lengthOf(scene)).toBeLessThan(60_000);
      // Nobody plays a scene with an empty chair in it.
      const missing = Number(Object.keys(scene.cast)[0]);
      expect(castFor(scene, people(12).filter(({ seat }) => seat !== missing))).toBeUndefined();
    }
  });
  it('starts with nobody held and nobody out', () => {
    const crowd = new Crowd();
    expect([crowd.size, crowd.hold.size, crowd.outs.size]).toEqual([0, 0, 0]);
  });
});
