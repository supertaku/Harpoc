import { ambientLine } from '../../src/features/pocket/conversations';
import { describe, expect, it } from '@jest/globals';
import { periodAt, daylight } from '../../src/features/pocket/daylight';
import { propsFor } from '../../src/features/pocket/scenery';
import { materialAt } from '../../src/features/pocket/plans';
import { grove, outskirts } from '../../src/features/pocket/outskirts';
import { evaluationPasscode } from '../../src/features/pocket/passcode';
import { templates } from '../../src/features/pocket/model';
import { indoorScenes } from '../../src/features/pocket/indoor';
import selection from '../../scripts/assets/limezu-selection.json';
describe('Living districts', () => {
  it('holds one speaker through crowd changes, yields to interaction, then leaves quiet time', () => {
    const one = { sprite: 15, text: 'Hello!' };
    const other = { sprite: 8, text: 'Hi!' };
    const active = ambientLine(undefined, one, 18, false);
    expect(active?.sprite).toBe(15);
    expect(ambientLine(active, other, 24, false)).toBe(active);
    expect(ambientLine(active, other, 25, true)).toBeUndefined();
    expect(ambientLine(active, other, 36, false)).toBeUndefined();
    expect(ambientLine(undefined, other, 91, false)).toBeUndefined();
    expect(ambientLine(undefined, other, 92, false)?.sprite).toBe(8);
  });
  it('follows local hours through all four periods and across midnight', () => {
    expect(Array.from({ length: 24 }, (_, i) => periodAt(i))).toEqual([
      ...Array(5).fill('evening'),
      ...Array(7).fill('morning'),
      ...Array(5).fill('afternoon'),
      ...Array(2).fill('sunset'),
      ...Array(5).fill('evening'),
    ]);
    expect(new Set(Object.values(daylight).map((p) => p.join()))).toHaveProperty('size', 4);
  });
  it('keeps the public walkthrough code as four digits including its leading zero', () => {
    expect(evaluationPasscode('0109')).toBe(true);
    for (const other of ['109', '01090', ' 0109', '0000', '0108', ''])
      expect(evaluationPasscode(other)).toBe(false);
  });
  it('uses freestanding canopies and keeps the meadow blanket clear of the creek', () => {
    for (let theme = 0; theme < templates.length; theme++) {
      const pieces = [...propsFor(theme), ...outskirts(theme)].flatMap((piece) => grove(piece, theme));
      expect(pieces.some(([id]) => id === 'copse')).toBe(false);
      if (theme === 0) {
        for (const [id, x, y, width] of pieces) {
          if (id === 'picnic') {
            for (const offset of [-0.5, 0, 0.5])
              expect(materialAt(theme, (x + width * offset) / 100, y / 100)).not.toBe('water');
          }
        }
      }
    }
  });
  it('has edge dressing on every side of all districts using only the selected pack', () => {
    const valid = new Set(selection.assets.map((a) => a.id));
    for (let theme = 0; theme < templates.length; theme++) {
      const objects = indoorScenes[theme]?.edge ?? outskirts(theme);
      for (const [name] of objects)
        expect(valid.has(name.includes('.') ? name : 'prop.town.' + name)).toBe(true);
      expect(objects.some(([, x]) => x < 6) && objects.some(([, x]) => x > 94)).toBe(true);
      expect(objects.some(([, , y]) => y < (indoorScenes[theme] ? 24 : 12)) &&
        objects.some(([, , y]) => y > (indoorScenes[theme] ? 80 : 90))).toBe(true);
    }
  });
});
