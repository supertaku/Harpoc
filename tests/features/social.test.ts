import { describe, expect, it } from '@jest/globals';
import manifest from '../../assets/manifests/limezu.json';
import type { AssetManifest } from '../../src/assets/types';
import { resolveAppearance } from '../../src/assets/customization/resolveAppearance';
import { randomizeCharacterAppearance } from '../../src/assets/customization/characterCatalog';
import { socialCostume } from '../../src/features/pocket/social';

const pack = manifest as unknown as AssetManifest;
const base = randomizeCharacterAppearance(
  pack,
  { id: 'social-test', bodyAssetId: '', pantsAssetId: '', topAssetId: '', footwearAssetId: '' },
  () => 0.5,
);
// Each place owns 80 lanes of three people, starting at 10000.
const crowd = (theme: number) => Array.from({ length: 240 }, (_, i) => 10_000 + theme * 240 + i);

describe('What saved visitors wear', () => {
  it('gives the same valid outfit to the same visitor every time', () => {
    for (const theme of [1, 4, 6, 8, 9, 11]) {
      const dressed = crowd(theme).map((sprite) => socialCostume(sprite, base)).filter((look) => look !== base);
      expect(dressed.length).toBeGreaterThan(0);
      expect(crowd(theme).map((sprite) => socialCostume(sprite, base)).filter((look) => look !== base)).toEqual(dressed);
      expect(dressed.flatMap((look) => resolveAppearance(look, pack).issues)).toEqual([]);
    }
  });
  it('dresses workers for their place', () => {
    const accessories = (theme: number) =>
      crowd(theme).flatMap((sprite) => socialCostume(sprite, base).accessoryAssetIds ?? []);
    expect(accessories(9)).toContain('character.accessory.chef-hat');
    expect(accessories(11)).toContain('character.accessory.medical-mask');
  });
  it('leaves everyone outside the visitor range as they are', () => {
    for (const sprite of [0, 1201, 9_999, 10_000 + 17 * 240]) expect(socialCostume(sprite, base)).toBe(base);
  });
});
