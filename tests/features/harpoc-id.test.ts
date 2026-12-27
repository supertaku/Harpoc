import { describe, expect, it } from '@jest/globals';
import { advance, clipAt, drag, grab, hangIn, hangUp, letGo, touch, turnOver, weightAt, type Hang, type Swing } from '../../src/features/pocket/cardSwing';
import { cardWords, daysSince, spoken } from '../../src/features/pocket/cardWords';

const at = (...parts: [number, number, number, number?, number?]) => new Date(...(parts as [number, number, number])).setHours(parts[3] ?? 0, parts[4] ?? 0);
const facts = { name: 'Sam', since: at(2026, 10, 15, 23, 50), places: 1, logins: 1, notes: 1 };

describe('What the Harpoc ID says', () => {
  it('counts days on the calendar, from midnight to midnight', () => {
    expect(daysSince(facts.since, new Date(2026, 10, 15, 23, 59))).toBe(0);
    expect(daysSince(facts.since, new Date(2026, 10, 16, 0, 1))).toBe(1);
    expect(daysSince(facts.since, new Date(2026, 11, 27, 12))).toBe(42);
    // Clocks may change on the way, or be set back.
    for (let day = 0; day < 400; day++) expect(daysSince(at(2026, 0, 1, 12), new Date(2026, 0, 1 + day, 12))).toBe(day);
    expect(daysSince(facts.since, new Date(2020, 0, 1))).toBe(0);
  });
  it('says one place and several places', () => {
    expect(cardWords(facts, new Date(2026, 10, 16)).counts.map(({ count, label }) => `${count} ${label}`)).toEqual(['1 Place', '1 Password', '1 Note']);
    const many = cardWords({ ...facts, places: 5, logins: 0, notes: 12 }, new Date(2026, 11, 27));
    expect(many.counts.map(({ count, label }) => `${count} ${label}`)).toEqual(['5 Places', '0 Passwords', '12 Notes']);
    expect(many.safe).toBe('Safe with Pip for 42 days');
    expect(cardWords(facts, new Date(2026, 10, 16)).safe).toBe('Safe with Pip for 1 day');
    expect(cardWords(facts, new Date(2026, 10, 15)).safe).toBe('Safe with Pip since today');
  });
  it('reads everything out loud, with and without a name', () => {
    const now = new Date(2026, 11, 27);
    expect(spoken(cardWords(facts, now))).toMatch(/^Harpoc ID for Sam\. Safe with Pip for 42 days\. 1 place, 1 password, 1 note\. With Harpoc since .*2026\.$/);
    expect(spoken(cardWords({ ...facts, name: undefined }, now))).toMatch(/^Harpoc ID\. Safe/);
  });
});

const play = (s: Swing, hang: Hang, seconds: number, each?: () => void) => {
  for (let t = 0; t < seconds; t += 1 / 60) { advance(s, hang, 1 / 60); each?.(); }
};
const middle = ({ anchor, reach, arm }: Hang) => ({ x: anchor.x, y: anchor.y + reach + arm });

describe('How the Harpoc ID moves', () => {
  it.each([[320, 568, 24, 0], [360, 800, 28, 24], [411, 914, 40, 24], [600, 960, 24, 48], [800, 360, 24, 24], [1280, 800, 24, 24]])('fits a %ix%i screen', (width, height, top, bottom) => {
    const { card, gap, anchor, reach } = hangIn(width, height, top, bottom), edge = anchor.y + reach + gap;
    expect(card.width).toBeLessThanOrEqual(width * 0.75);
    expect(edge).toBeGreaterThan(top + 20);
    expect(edge + card.height).toBeLessThanOrEqual(height - bottom);
  });
  it('drops in, comes to rest in the middle and sleeps', () => {
    const hang = hangIn(390, 800, 28, 24), s = hangUp(hang, 300);
    play(s, hang, 0.3);
    expect(s.awake).toBe(true);
    play(s, hang, 12);
    expect(s.awake).toBe(false);
    expect(s.points[weightAt]!.x).toBeCloseTo(hang.anchor.x, 0);
    expect(s.points[weightAt]!.y).toBeCloseTo(middle(hang).y, -1);
    // Asleep, nothing moves at all.
    const before = JSON.stringify(s);
    play(s, hang, 1);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('is only held where the card is', () => {
    const hang = hangIn(390, 800, 28, 24), s = hangUp(hang), { x, y } = middle(hang);
    expect(touch(s, hang, x, y)).toBeDefined();
    expect(touch(s, hang, x + hang.card.width / 2 + 20, y)).toBeUndefined();
    expect(touch(s, hang, x, 10)).toBeUndefined();
    grab(s, hang, 5, 790);
    expect(s.held).toBeUndefined();
  });
  it('stays hooked to its strap and near the screen, however hard it is pulled and thrown', () => {
    const hang = hangIn(390, 800, 28, 24), s = hangUp(hang), { x, y } = middle(hang);
    const check = () => {
      const clip = s.points[clipAt]!, end = s.points[weightAt]!;
      expect(Math.hypot(end.x - clip.x, end.y - clip.y)).toBeCloseTo(hang.arm, 0);
      expect(Math.hypot(clip.x - hang.anchor.x, clip.y - hang.anchor.y)).toBeLessThan(hang.reach + 190);
    };
    for (const [dx, dy] of [[-500, 900], [600, 300], [0, 1500], [-900, -900]] as const) {
      grab(s, hang, s.points[weightAt]!.x, s.points[weightAt]!.y);
      expect(s.held).toBeDefined();
      drag(s, x + dx, y + dy);
      play(s, hang, 0.4, check);
      letGo(s, dx * 6);
      play(s, hang, 0.6, check);
    }
    play(s, hang, 20, check);
    expect(s.awake).toBe(false);
  });
  it('turns over and back, and a throw spins it once', () => {
    const hang = hangIn(390, 800, 28, 24), s = hangUp(hang), { x, y } = middle(hang);
    turnOver(s, 1, false);
    play(s, hang, 6);
    expect(Math.cos(s.yaw)).toBeCloseTo(-1, 2);
    turnOver(s, 1, false);
    play(s, hang, 6);
    expect(Math.cos(s.yaw)).toBeCloseTo(1, 2);
    const from = s.goal;
    grab(s, hang, x, y);
    letGo(s, 1200);
    expect(s.goal - from).toBeCloseTo(Math.PI * 2);
    play(s, hang, 8);
    expect(Math.cos(s.yaw)).toBeCloseTo(1, 2);
  });
  it('turns over at once when movement is off', () => {
    const s = hangUp(hangIn(390, 800));
    for (const side of [1, -1, -1, 1]) {
      const back = Math.cos(s.yaw) > 0;
      turnOver(s, side, true);
      expect(s.yaw).toBe(back ? Math.PI : 0);
      expect(s.yawV).toBe(0);
    }
  });
  it('makes Pip dizzy when shaken, not after one push', () => {
    const hang = hangIn(390, 800, 28, 24), s = hangUp(hang), { x, y } = middle(hang);
    grab(s, hang, x, y);
    drag(s, x + 80, y);
    play(s, hang, 0.2);
    letGo(s, 0);
    play(s, hang, 4);
    expect(s.dizzy).toBe(false);
    grab(s, hang, x, y);
    for (let i = 0; i < 12; i++) { drag(s, x + (i % 2 ? 130 : -130), y); play(s, hang, 0.15); }
    expect(s.dizzy).toBe(true);
  });
});
