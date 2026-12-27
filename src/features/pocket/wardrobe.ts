import raw from '../../../assets/manifests/limezu.json';
import { randomizeCharacterAppearance } from '../../assets/customization/characterCatalog';
import { limezuAssetProvider } from '../../assets/providers/builtInAssetProviders';
import type { AssetManifest } from '../../assets/types';
import type { Appearance } from '../../contracts/appearance';
import { newcomer, wardrobe } from './model';
import { seededRandom } from './seededRandom';
import { socialCostume } from './social';

export const pack = limezuAssetProvider ? (raw as unknown as AssetManifest) : undefined;
// The art list as it was when the first characters moved in. Never add to it.
const firstWardrobe = pack && {
  ...pack,
  assets: pack.assets.filter(({ id }) => {
    if (id.startsWith('character.outfit.')) return !id.includes('.variant-');
    const hair = /^character\.hair\.style-(\d+)\.variant-(\d+)$/.exec(id);
    return !hair || (Number(hair[1]) <= 12 && Number(hair[2]) <= 2);
  }),
};
// Everyone new gets a natural face. Lavender ones can still be chosen by hand.
const fullWardrobe = pack && {
  ...pack,
  assets: pack.assets.filter(({ id }) => !/^character\.body\.adult-tone-0[89]$/.test(id)),
  characterCombinations: pack.characterCombinations?.filter(({ bodyAssetId }) => !/-0[89]$/.test(bodyAssetId)),
};
const looks = new Map<number, Appearance>();
export function appearance(sprite: number) {
  const known = looks.get(sprite);
  if (known) return known;
  const look = drawLook(sprite);
  if (look) {
    if (looks.size >= 600) looks.delete(looks.keys().next().value!);
    looks.set(sprite, look);
  }
  return look;
}
// Bright and always the same, so newcomers stand out from everyone else.
const uniform = {
  bodyAssetId: 'character.body.adult-tone-03', outfitAssetId: 'character.outfit.full.style-16', accessoryAssetIds: ['character.accessory.snapback'],
};
function drawLook(sprite: number) {
  const fresh = sprite >= wardrobe;
  const list = fresh ? fullWardrobe : firstWardrobe;
  if (!list) return;
  const look = randomizeCharacterAppearance(
    list,
    {
      id: 'pocket-' + sprite,
      bodyAssetId: '',
      pantsAssetId: '',
      topAssetId: '',
      footwearAssetId: '',
    },
    seededRandom('pocket-look-' + sprite),
  );
  if (sprite === newcomer) return { ...look, ...uniform };
  // Keep faces visible by default. All accessories remain available in the studio.
  const accessory = ['glasses', '', 'beanie', '', '', 'snapback'][sprite]
    ?? (fresh ? ['glasses', 'beanie', 'snapback', 'detective-hat'][sprite % 23] : undefined);
  return socialCostume(sprite, {
    ...look,
    accessoryAssetIds: accessory ? ['character.accessory.' + accessory] : [],
  });
}
