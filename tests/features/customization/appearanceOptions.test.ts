import { describe, expect, it } from '@jest/globals';
import { placeholderAssetProvider } from '../../../src/assets/providers/builtInAssetProviders';
import type { AssetManifest } from '../../../src/assets/types';
import { validateAssetManifest } from '../../../src/assets/validation/manifest';
import { getAppearanceLayerOptions } from '../../../src/assets/customization/characterCatalog';

describe('getAppearanceLayerOptions', () => {
  it('requires declared body compatibility for core outfit options while allowing undeclared optional compatibility', async () => {
    const source = await placeholderAssetProvider.loadManifest();
    const undeclaredTop = {
      id: 'character.top.undeclared',
      category: 'character',
      texturePath: 'textures/characters/top-undeclared.png',
      dimensions: { width: 16, height: 12 },
      layerOrder: ['top'],
    } as const;
    const manifest: AssetManifest = {
      ...source,
      assets: [...source.assets, undeclaredTop],
    };

    expect(validateAssetManifest(manifest)).toEqual([]);

    const coreOptions = getAppearanceLayerOptions(manifest, 'top', 'standard', true);
    const optionalOptions = getAppearanceLayerOptions(manifest, 'top', 'standard', false);

    expect(coreOptions.map(({ id }) => id)).toContain('character.top.casual');
    expect(coreOptions.map(({ id }) => id)).not.toContain('character.top.undeclared');
    expect(optionalOptions.map(({ id }) => id)).toContain('character.top.undeclared');
  });
});
