import { describe, expect, it, jest } from '@jest/globals';

jest.mock('expo-file-system', () => ({ File: class {}, Directory: class {}, Paths: {} }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('../../src/features/demo/autofill', () => ({ phoneTools: () => undefined }));

import { aimed, fan, onFan, petal, reach } from '../../src/features/pocket/fan';
import { guessBadge, guessPlace, newLogo } from '../../src/features/pocket/guess';
import { appLogos, bankLogos, isLogo } from '../../src/features/pocket/logos';
import { templates } from '../../src/features/pocket/model';

describe('The menu in the corner', () => {
  it('has Town, My logins and Add, with room between them', () => {
    expect(fan.map(({ label }) => label)).toEqual(['Town', 'My logins', 'Add']);
    const spots = fan.map(({ angle }) => onFan(angle));
    for (let i = 1; i < spots.length; i++) expect(Math.hypot(spots[i]!.x - spots[i - 1]!.x, spots[i]!.y - spots[i - 1]!.y)).toBeGreaterThan(petal + 8);
    // Nothing goes past the button's own right or bottom edge.
    for (const { x, y } of spots) { expect(x).toBeLessThan(1); expect(y).toBeLessThan(1); }
  });
  it('knows where a finger points, however far it went', () => {
    fan.forEach(({ angle }, i) => {
      for (const far of [50, reach, 300]) for (const off of [-18, 0, 18]) {
        const { x, y } = onFan(angle + off, far);
        expect(aimed(x, y)).toBe(i);
      }
    });
  });
  it('points at nothing on the button itself, or away from the others', () => {
    expect(aimed(0, 0)).toBeUndefined();
    expect(aimed(-20, -20)).toBeUndefined();
    expect(aimed(90, 0)).toBeUndefined();
    expect(aimed(40, 90)).toBeUndefined();
  });
});

describe('Logos', () => {
  it.each([
    ['Facebook', 'Facebook'], ['my fb', 'Facebook'], ['FB Messenger', 'Messenger'], ['IG', 'Instagram'], ['insta business', 'Instagram'], ['Tik Tok', 'TikTok'], ['yt', 'YouTube'], ['YouTube Premium', 'YouTube'],
    ['Snapchat', 'Snapchat'], ['WorkSched', 'WorkSched'], ['Penbrothers HR', 'Penbrothers'], ['Darwinbox', 'Darwinbox'], ['Twitter', 'X'], ['LinkedIn', 'LinkedIn'],
    ['BDO • Savings', 'BDO'], ['Metrobank', 'Metrobank'], ['LANDBANK iAccess', 'Landbank'], ['Union Bank', 'UnionBank'], ['UnionDigital', 'UnionDigital'], ['PNB', 'PNB'], ['Security Bank', 'Security Bank'],
    ['RCBC Pulz', 'RCBC'], ['China Bank', 'China Bank'], ['EastWest', 'EastWest'], ['PSBank', 'PSBank'], ['Maybank2u', 'Maybank'], ['AUB', 'AUB'], ['SeaBank', 'MariBank'], ['PayMaya', 'Maya'], ['G-Cash', 'GCash'],
  ])('%s gets the %s logo', (name, mark) => {
    expect(guessBadge(name)).toBe(mark);
    expect(isLogo(mark)).toBe(true);
  });
  it.each(['Hometown Bank', 'Big Brew', 'Migraine diary', 'UNO nights', 'Workshop', 'Palawan trip', 'Mayan ruins', 'Xbox', 'Max gym', 'Bytes'])('%s gets no logo', (name) => {
    expect(isLogo(guessBadge(name))).toBe(false);
  });
  it('has every one of them once, each with its own picture', () => {
    const all = [...bankLogos, ...appLogos];
    expect(new Set(all.map(({ mark }) => mark)).size).toBe(all.length);
    expect(all.filter(({ image }) => image === undefined).map(({ mark }) => mark)).toEqual(['Gmail', 'WorkSched', 'Spotify']);
  });
  it('reaches logins that were here before, but never replaces a choice', () => {
    expect(newLogo({ name: 'Facebook', badge: '💬' })).toBe('Facebook');
    expect(newLogo({ name: 'Metrobank', badge: '🔑' })).toBe('Metrobank');
    expect(newLogo({ name: 'Facebook', badge: '🌸' })).toBeUndefined();
    expect(newLogo({ name: 'Pottery', badge: '🔑' })).toBeUndefined();
  });
  it('sends banks, social media and work where they belong', () => {
    const rooms = templates.map(({ name }, theme) => ({ name, theme }));
    const where = (name: string) => templates[rooms[guessPlace(name, rooms)!]!.theme]!.name;
    expect(['PNB', 'RCBC', 'HSBC', 'Komo'].map(where)).toEqual(Array(4).fill(where('Metrobank')));
    expect(['fb', 'IG', 'X', 'Snapchat'].map(where)).toEqual(Array(4).fill(where('Facebook')));
    expect(['WorkSched', 'Penbrothers', 'Darwinbox'].map(where)).toEqual(Array(3).fill(where('Office')));
  });
});
