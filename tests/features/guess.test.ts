import { describe, expect, it } from '@jest/globals';
import { guessBadge, guessPlace, placeToBuild, plainKey } from '../../src/features/pocket/guess';

describe('First guesses for a new login', () => {
  it.each([['Beachside Bank', '🏦'], ['Sunny Café', '☕'], ['School portal', '🎓'], ['Home Wi-Fi', '📶'], ['My thing', plainKey], ['', plainKey]])(
    'gives %s the icon %s', (name, icon) => expect(guessBadge(name)).toBe(icon));

  it('prefers a known app over its kind', () => expect(guessBadge('my gmail account')).toBe('Gmail'));

  it('suggests a place only when the town has one', () => {
    const rooms = [{ name: 'Home', theme: 0 }, { name: 'Downtown', theme: 1 }];
    expect(guessPlace('Beachside Bank', rooms)).toBe(1);
    expect(guessPlace('School portal', rooms)).toBeUndefined();
    expect(guessPlace('Sunny Café', rooms)).toBeUndefined();
  });

  it('sends films, email and the like home, wherever that is in the list', () => {
    const rooms = [{ name: 'Office', theme: 13 }, { name: 'Our house', theme: 14 }];
    for (const name of ['Netflix', 'Gmail', 'Meralco']) expect(guessPlace(name, rooms)).toBe(1);
    expect(guessPlace('My thing', rooms)).toBeUndefined();
    expect(guessPlace('Netflix', [{ name: 'Office', theme: 13 }])).toBeUndefined();
  });

  it('offers to build a place only when the town has nothing like it', () => {
    const home = [{ name: 'Home', theme: 14 }];
    expect(placeToBuild('Beachside Bank', home)).toBe(1);
    expect(placeToBuild('Sunny Café', home)).toBe(9);
    expect(placeToBuild('My thing', home)).toBeUndefined();
    expect(placeToBuild('Beachside Bank', [...home, { name: 'Money', theme: 1 }])).toBeUndefined();
    expect(placeToBuild('Beachside Bank', [...home, { name: 'downtown', theme: 3 }])).toBeUndefined();
  });
});
