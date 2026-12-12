import { describe, expect, it } from '@jest/globals';
import { alternateAssetProvider, placeholderAssetProvider } from '../../src/assets/providers/builtInAssetProviders';
import { AssetManifestValidationError } from '../../src/assets/providers/manifestAssetProvider';
import { AssetRegistry } from '../../src/assets/registry';
import { textureSourceFor } from '../../src/assets/textureSources';
import type { AnimationDefinition, AssetManifest, AssetProvider } from '../../src/assets/types';
import { validateAssetManifest } from '../../src/assets/validation/manifest';

function providerWithAnimations(
  id: string,
  baseManifest: AssetManifest,
  animations?: readonly AnimationDefinition[],
): AssetProvider {
  const { animations: _baseAnimations, ...manifestWithoutAnimations } = baseManifest;
  const manifest: AssetManifest = {
    ...manifestWithoutAnimations,
    pack: { ...baseManifest.pack, id },
    ...(animations === undefined ? {} : { animations }),
  };

  return {
    id,
    loadManifest: async () => manifest,
    resolveAsset: (assetId) => manifest.assets.find(({ id: definitionId }) => definitionId === assetId),
  };
}

describe('asset providers and registry', () => {
  it('loads and validates both built-in pack manifests', async () => {
    for (const provider of [placeholderAssetProvider, alternateAssetProvider]) {
      const manifest = await provider.loadManifest();

      expect(manifest.pack.id).toBe(provider.id);
      expect(validateAssetManifest(manifest)).toEqual([]);
    }
  });

  it('resolves the same semantic ID under either selected provider', async () => {
    const registry = new AssetRegistry();
    const sharedId = 'terrain.grass.default';

    await registry.selectProvider(placeholderAssetProvider);
    const placeholderResult = registry.resolve(sharedId);

    await registry.selectProvider(alternateAssetProvider);
    const alternateResult = registry.resolve(sharedId);

    expect(placeholderResult).toMatchObject({
      requestedId: sharedId,
      definition: { id: sharedId },
      providerId: 'placeholder',
      usedFallback: false,
    });
    expect(alternateResult).toMatchObject({
      requestedId: sharedId,
      definition: { id: sharedId },
      providerId: 'alternate',
      usedFallback: false,
    });
    expect(textureSourceFor(placeholderResult.providerId, sharedId)).toBeDefined();
    expect(textureSourceFor(alternateResult.providerId, sharedId)).toBeDefined();
  });

  it('exposes only the active provider manifest and requires a selection', async () => {
    const registry = new AssetRegistry();

    expect(() => registry.getActiveManifest()).toThrow('No asset provider is selected');

    await registry.selectProvider(placeholderAssetProvider);
    expect(registry.getActiveManifest().pack.id).toBe('placeholder');

    await registry.selectProvider(alternateAssetProvider);
    expect(registry.getActiveManifest().pack.id).toBe('alternate');
  });

  it('uses the category fallback when an asset is missing', async () => {
    const registry = new AssetRegistry();
    await registry.selectProvider(placeholderAssetProvider);

    expect(registry.resolve('building.house.missing')).toMatchObject({
      requestedId: 'building.house.missing',
      definition: { id: 'building.house.small' },
      providerId: 'placeholder',
      usedFallback: true,
    });
  });

  it('uses the default fallback when the requested category is unknown', async () => {
    const registry = new AssetRegistry();
    await registry.selectProvider(placeholderAssetProvider);

    expect(registry.resolve('unknown.feature.missing')).toMatchObject({
      requestedId: 'unknown.feature.missing',
      definition: { id: 'terrain.grass.default' },
      providerId: 'placeholder',
      usedFallback: true,
    });
  });

  it('exposes only the selected provider animation catalog and requires a selection', async () => {
    const baseManifest = await placeholderAssetProvider.loadManifest();
    const firstCatalog: readonly AnimationDefinition[] = [{
      id: 'animation.idle.south',
      direction: 'south',
      frames: ['character.body.standard'],
      duration: 1000,
      loop: true,
    }];
    const secondCatalog: readonly AnimationDefinition[] = [{
      id: 'animation.idle.north',
      direction: 'north',
      frames: ['character.body.standard'],
      duration: 800,
      loop: false,
    }];
    const registry = new AssetRegistry();

    expect(() => registry.getAnimationDefinitions()).toThrow('No asset provider is selected');

    await registry.selectProvider(providerWithAnimations('registry-first', baseManifest, firstCatalog));
    expect(registry.getAnimationDefinitions()).toEqual(firstCatalog);

    await registry.selectProvider(providerWithAnimations('registry-second', baseManifest, secondCatalog));
    expect(registry.getAnimationDefinitions()).toEqual(secondCatalog);

    await registry.selectProvider(providerWithAnimations('registry-empty', baseManifest));
    expect(registry.getAnimationDefinitions()).toEqual([]);
  });

  it('rejects a provider with an invalid manifest without selecting it', async () => {
    const validManifest = await placeholderAssetProvider.loadManifest();
    const invalidManifest = {
      ...validManifest,
      fallbacks: {
        ...validManifest.fallbacks,
        building: 'building.missing.house',
      },
    };
    const invalidProvider = {
      id: 'invalid',
      loadManifest: async () => invalidManifest,
      resolveAsset: () => undefined,
    };
    const registry = new AssetRegistry();

    await expect(registry.selectProvider(invalidProvider)).rejects.toBeInstanceOf(
      AssetManifestValidationError,
    );
    expect(() => registry.resolve('terrain.grass.default')).toThrow('No asset provider is selected');
  });
});
