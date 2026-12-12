import { describe, expect, it } from '@jest/globals';
import type { Appearance } from '../../../src/contracts/appearance';
import { updateAppearanceForResident } from '../../../src/features/customization/appearanceState';

const residentOneOriginal: Appearance = {
  id: 'appearance-one-original',
  bodyAssetId: 'character.body.standard',
  topAssetId: 'character.top.casual',
  pantsAssetId: 'character.pants.jeans',
  footwearAssetId: 'character.footwear.sneakers',
};

const residentOneUpdated: Appearance = {
  ...residentOneOriginal,
  id: 'appearance-one-updated',
  topAssetId: 'character.top.sweater',
};

const residentTwoAppearance: Appearance = {
  ...residentOneOriginal,
  id: 'appearance-two',
  bodyAssetId: 'character.body.round',
};

describe('updateAppearanceForResident', () => {
  it('commits the appearance for one Resident ID without changing other entries', () => {
    const current = new Map([
      ['resident-one', residentOneOriginal],
      ['resident-two', residentTwoAppearance],
    ]);

    const updated = updateAppearanceForResident(current, 'resident-one', residentOneUpdated);

    expect(updated).not.toBe(current);
    expect(updated.get('resident-one')).toBe(residentOneUpdated);
    expect(updated.get('resident-two')).toBe(residentTwoAppearance);
    expect(current.get('resident-one')).toBe(residentOneOriginal);
    expect(current.get('resident-two')).toBe(residentTwoAppearance);
  });
});
