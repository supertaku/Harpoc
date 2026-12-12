import { describe, expect, it } from '@jest/globals';
import { alternateAssetProvider, limezuAssetProvider, placeholderAssetProvider } from '../../src/assets/providers/builtInAssetProviders';
import { textureSourceFor } from '../../src/assets/textureSources';

describe('textureSourceFor', () => {
  it('provides a texture source for every semantic asset in both built-in packs', async () => {
    const providers = [placeholderAssetProvider, alternateAssetProvider, ...(limezuAssetProvider ? [limezuAssetProvider] : [])];
    for (const provider of providers) {
      const manifest = await provider.loadManifest();

      expect(manifest.assets.length).toBeGreaterThan(0);
      for (const asset of manifest.assets) {
        expect(textureSourceFor(provider.id, asset.id)).toBeDefined();
      }
    }
  });

  it('leaves LimeZu texture lookup empty while its generated premium bundle is disabled', () => {
    if (!limezuAssetProvider) {
      expect(textureSourceFor('limezu', 'terrain.grass.default')).toBeUndefined();
    }
  });
});
