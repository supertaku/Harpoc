import { describe, expect, it } from '@jest/globals';
import type { Appearance } from '../../../src/contracts/appearance';
import {
  resetAppearanceDraft,
  selectResidentAppearance,
  styleTarget,
  updateAppearanceForResident,
} from '../../../src/features/customization/appearanceState';

describe('styleTarget', () => {
  const center = { x: 300, y: 100 };
  const targets = [
    { id: 'a', position: { x: 100, y: 100 } },
    { id: 'b', position: { x: 300, y: 115 } },
  ];
  it('prefers an explicit selection, otherwise choosing the closest hit target', () => {
    expect(styleTarget('a', targets, targets, center)).toBe('a');
    expect(styleTarget(null, targets, targets, center)).toBe('b');
  });
  it('ignores old selections and hit targets when entering a new scene', () => {
    expect(styleTarget('b', [{ id: 'a' }], targets, center)).toBe('a');
    expect(styleTarget(null, [{ id: 'c' }], targets, center)).toBe('c');
    expect(styleTarget('a', [], targets, center)).toBeNull();
  });
});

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

  it('keeps confirmed choices ahead of provider-specific deterministic fixture defaults', () => {
    const firstPackDefault: Appearance = {
      ...residentOneOriginal,
      id: 'fixture-default-first-pack',
      bodyAssetId: 'character.body.standard',
    };
    const secondPackDefault: Appearance = {
      ...residentOneOriginal,
      id: 'fixture-default-second-pack',
      bodyAssetId: 'character.body.adult-tone-01',
      eyeAssetId: 'character.eyes.adult-variant-01',
      outfitAssetId: 'character.outfit.full.style-01',
    };
    const firstPackDefaults = new Map([['resident-one', firstPackDefault]]);
    const secondPackDefaults = new Map([['resident-one', secondPackDefault]]);
    const noConfirmedChoices = new Map<string, Appearance>();
    const confirmedChoices = updateAppearanceForResident(
      noConfirmedChoices,
      'resident-one',
      residentOneUpdated,
    );

    expect(selectResidentAppearance(noConfirmedChoices, firstPackDefaults, 'resident-one', residentTwoAppearance))
      .toBe(firstPackDefault);
    expect(selectResidentAppearance(noConfirmedChoices, secondPackDefaults, 'resident-one', residentTwoAppearance))
      .toBe(secondPackDefault);
    expect(selectResidentAppearance(confirmedChoices, secondPackDefaults, 'resident-one', residentTwoAppearance))
      .toBe(residentOneUpdated);
    expect(selectResidentAppearance(confirmedChoices, firstPackDefaults, 'resident-one', residentTwoAppearance))
      .toBe(residentOneUpdated);
  });

  it('resets an active draft to the selected pack default while preserving its identity', () => {
    const resetBaseline: Appearance = {
      ...residentOneOriginal,
      id: 'pack-default-id',
      bodyAssetId: 'character.body.round',
    };

    expect(resetAppearanceDraft(residentOneUpdated, resetBaseline)).toEqual({
      ...resetBaseline,
      id: residentOneUpdated.id,
    });
  });
});
