import { describe, expect, it } from '@jest/globals';
import type { Appearance } from '../../src/contracts/appearance';
import { resolveAppearance } from '../../src/assets/customization/resolveAppearance';
import { alternateAssetProvider, placeholderAssetProvider } from '../../src/assets/providers/builtInAssetProviders';
import type { AssetDefinition, AssetManifest } from '../../src/assets/types';
import { validateAssetManifest } from '../../src/assets/validation/manifest';

const providers = [placeholderAssetProvider, alternateAssetProvider];

function cloneManifest(manifest: AssetManifest): AssetManifest {
  return JSON.parse(JSON.stringify(manifest)) as AssetManifest;
}

function outfitForLayer(manifest: AssetManifest, layer: string): string {
  const definition = manifest.assets.find((asset) => asset.layerOrder?.length === 1 && asset.layerOrder[0] === layer);
  if (!definition) throw new Error(`No ${layer} asset in ${manifest.pack.id}.`);
  return definition.id;
}

function appearanceFor(manifest: AssetManifest, overrides: Partial<Appearance> = {}): Appearance {
  const combination = manifest.characterCombinations?.[0];
  if (!combination) throw new Error(`No character combination in ${manifest.pack.id}.`);

  return {
    id: 'appearance-test',
    bodyAssetId: combination.bodyAssetId,
    topAssetId: outfitForLayer(manifest, 'top'),
    pantsAssetId: outfitForLayer(manifest, 'pants'),
    footwearAssetId: outfitForLayer(manifest, 'footwear'),
    ...overrides,
  };
}

describe('resolveAppearance', () => {
  it('composes valid body, outfit, hair, and accessory layers in the manifest order for both packs', async () => {
    for (const provider of providers) {
      const manifest = await provider.loadManifest();
      const appearance = appearanceFor(manifest, {
        hairAssetIds: ['character.hair.short'],
        accessoryAssetIds: ['character.accessory.glasses'],
      });

      const result = resolveAppearance(appearance, manifest);

      expect(result.providerId).toBe(manifest.pack.id);
      expect(result.appearanceId).toBe(appearance.id);
      expect(result.issues).toEqual([]);
      const selectedLayers = new Set(['body', 'top', 'pants', 'footwear', 'front-hair', 'glasses']);
      const bodyLayerOrder = manifest.assets.find(({ id }) => id === appearance.bodyAssetId)?.layerOrder ?? [];
      const expectedLayers = bodyLayerOrder.filter((layer) => selectedLayers.has(layer));
      const selectedAssetByLayer = new Map([
        ['body', appearance.bodyAssetId],
        ['top', appearance.topAssetId],
        ['pants', appearance.pantsAssetId],
        ['footwear', appearance.footwearAssetId],
        ['front-hair', 'character.hair.short'],
        ['glasses', 'character.accessory.glasses'],
      ]);
      expect(result.layers.map(({ layer }) => layer)).toEqual(expectedLayers);
      expect(result.layers.map(({ definition }) => definition.id)).toEqual(
        expectedLayers.map((layer) => selectedAssetByLayer.get(layer)),
      );
      expect(new Set(result.layers.map(({ layer }) => layer)).size).toBe(result.layers.length);
    }
  });

  it('resolves generated body, palette, clothing and accessory options in both packs', async () => {
    for (const provider of providers) {
      const manifest = await provider.loadManifest();
      const appearance = appearanceFor(manifest, {
        bodyAssetId: 'character.body.round',
        hairAssetIds: ['character.hair.curls'],
        topAssetId: 'character.top.casual',
        pantsAssetId: 'character.pants.jeans',
        footwearAssetId: 'character.footwear.sneakers',
        accessoryAssetIds: ['character.accessory.glasses', 'character.accessory.earrings'],
        paletteSelections: {
          'character.body.round': 'deep',
          'character.hair.curls': 'red',
          'character.top.casual': 'mint',
          'character.pants.jeans': 'charcoal',
          'character.footwear.sneakers': 'teal',
        },
      });

      const result = resolveAppearance(appearance, manifest);

      expect(result.providerId).toBe(provider.id);
      expect(result.issues).toEqual([]);
      expect(result.layers.map(({ definition }) => definition.id)).toEqual([
        'character.body.round.palette.deep',
        'character.pants.jeans.palette.charcoal',
        'character.footwear.sneakers.palette.teal',
        'character.top.casual.palette.mint',
        'character.accessory.earrings',
        'character.accessory.glasses',
        'character.hair.curls.palette.red',
      ]);
    }
  });

  it('uses the declared compatible combination when body and outfit types conflict', async () => {
    const source = await placeholderAssetProvider.loadManifest();
    const manifest = cloneManifest(source) as AssetManifest & { assets: AssetDefinition[] };
    const standardBody = manifest.assets.find(({ id }) => id === 'character.body.standard');
    if (!standardBody) throw new Error('Missing standard body fixture.');
    manifest.assets.push({
      ...standardBody,
      id: 'character.body.large',
      bodyType: 'large',
    });

    const appearance = appearanceFor(manifest, { bodyAssetId: 'character.body.large' });
    const result = resolveAppearance(appearance, manifest);

    expect(result.layers.find(({ layer }) => layer === 'body')?.definition.id).toBe('character.body.standard');
    expect(result.layers.find(({ layer }) => layer === 'top')?.definition.id).toBe('character.top.casual');
    expect(result.layers.find(({ layer }) => layer === 'body')?.usedFallback).toBe(true);
    expect(result.issues.map(({ code }) => code)).toContain('incompatible_body');
    expect(result.layers).toHaveLength(4);
  });

  it('resolves a declared body palette to its explicit in-pack variant', async () => {
    const source = await placeholderAssetProvider.loadManifest();
    const manifest = cloneManifest(source) as AssetManifest & { assets: AssetDefinition[] };
    const body = manifest.assets.find(({ id }) => id === 'character.body.standard');
    if (!body) throw new Error('Missing body fixture.');
    manifest.assets.push({
      ...body,
      id: 'character.body.standard.blue',
      texturePath: 'textures/characters/body-standard-blue.png',
    });
    const bodyIndex = manifest.assets.findIndex(({ id }) => id === body.id);
    manifest.assets[bodyIndex] = {
      ...body,
      supportedPalettes: ['blue'],
      paletteVariants: { blue: 'character.body.standard.blue' },
    };

    const result = resolveAppearance(
      appearanceFor(manifest, { paletteSelections: { 'character.body.standard': 'blue' } }),
      manifest,
    );

    const resolvedBody = result.layers.find(({ layer }) => layer === 'body');
    expect(resolvedBody?.definition.id).toBe('character.body.standard.blue');
    expect(resolvedBody?.selectedPalette).toBe('blue');
    expect(resolvedBody?.usedFallback).toBe(false);
    expect(result.issues).toEqual([]);
  });

  it('clears the requested body palette when an invalid outfit falls back to the default combination', async () => {
    const source = await placeholderAssetProvider.loadManifest();
    const manifest = cloneManifest(source) as AssetManifest & { assets: AssetDefinition[] };
    const standardBody = manifest.assets.find(({ id }) => id === 'character.body.standard');
    if (!standardBody) throw new Error('Missing standard body fixture.');
    const largeBodyId = 'character.body.large';
    const largePaletteBodyId = 'character.body.large.violet';
    manifest.assets.push(
      {
        ...standardBody,
        id: largeBodyId,
        bodyType: 'large',
        supportedPalettes: ['violet'],
        paletteVariants: { violet: largePaletteBodyId },
      },
      {
        ...standardBody,
        id: largePaletteBodyId,
        bodyType: 'large',
      },
    );
    for (const [sourceId, largeId] of [
      ['character.pants.jeans', 'character.pants.large'],
      ['character.footwear.sneakers', 'character.footwear.large'],
    ] as const) {
      const definition = manifest.assets.find(({ id }) => id === sourceId);
      if (!definition) throw new Error(`Missing ${sourceId} fixture.`);
      manifest.assets.push({ ...definition, id: largeId, compatibleBodyTypes: ['large'] });
    }

    const appearance = appearanceFor(manifest, {
      bodyAssetId: largeBodyId,
      topAssetId: 'character.top.missing',
      pantsAssetId: 'character.pants.large',
      footwearAssetId: 'character.footwear.large',
      paletteSelections: { [largeBodyId]: 'violet' },
    });

    const result = resolveAppearance(appearance, manifest);
    const resolvedBody = result.layers.find(({ layer }) => layer === 'body');

    expect(resolvedBody?.definition.id).toBe('character.body.standard');
    expect(resolvedBody?.selectedPalette).toBeUndefined();
    expect(resolvedBody?.usedFallback).toBe(true);
    expect(result.issues.map(({ code }) => code)).toContain('missing_asset');
    expect(result.issues.map(({ code }) => code)).toContain('missing_safe_fallback');
  });

  it('retains the base asset and reports unsupported palettes in built-in packs without mappings', async () => {
    for (const provider of providers) {
      const manifest = await provider.loadManifest();
      const appearance = appearanceFor(manifest, {
        paletteSelections: { 'character.body.standard': 'violet' },
      });

      const result = resolveAppearance(appearance, manifest);
      const resolvedBody = result.layers.find(({ layer }) => layer === 'body');

      expect(resolvedBody?.definition.id).toBe('character.body.standard');
      expect(resolvedBody?.selectedPalette).toBeUndefined();
      expect(result.issues.map(({ code }) => code)).toContain('unsupported_palette');
    }
  });

  it('omits missing or incompatible optional hair and accessory assets without invalidating the core outfit', async () => {
    const manifest = await placeholderAssetProvider.loadManifest();
    const appearance = appearanceFor(manifest, {
      hairAssetIds: ['character.hair.missing', 'character.top.casual'],
      accessoryAssetIds: ['character.accessory.glasses', 'character.accessory.glasses'],
    });

    const result = resolveAppearance(appearance, manifest);

    expect(result.layers.map(({ layer }) => layer)).toEqual(['body', 'pants', 'footwear', 'top', 'glasses']);
    expect(result.layers.filter(({ layer }) => layer === 'glasses')).toHaveLength(1);
    expect(result.issues.map(({ code }) => code)).toEqual([
      'missing_asset', 'invalid_layer', 'duplicate_layer',
    ]);
  });

  it('uses each pack’s safe declared combination for missing body and outfit IDs', async () => {
    for (const provider of providers) {
      const manifest = await provider.loadManifest();
      const appearance = appearanceFor(manifest, {
        bodyAssetId: 'character.body.missing',
        topAssetId: 'character.top.missing',
        pantsAssetId: 'character.pants.missing',
        footwearAssetId: 'character.footwear.missing',
      });

      const result = resolveAppearance(appearance, manifest);
      const combination = manifest.characterCombinations?.[0];

      expect(result.layers.find(({ layer }) => layer === 'body')?.definition.id).toBe(combination?.bodyAssetId);
      for (const assetId of combination?.outfitAssetIds ?? []) {
        expect(result.layers.map(({ definition }) => definition.id)).toContain(assetId);
      }
      expect(result.layers.every(({ usedFallback }) => usedFallback)).toBe(true);
      expect(result.issues.map(({ code }) => code).filter((code) => code === 'missing_asset')).toHaveLength(4);
    }
  });
});

describe('palette manifest validation', () => {
  it('rejects palette mappings to missing assets', async () => {
    const source = await placeholderAssetProvider.loadManifest();
    const manifest = cloneManifest(source) as AssetManifest & { assets: AssetDefinition[] };
    const bodyIndex = manifest.assets.findIndex(({ id }) => id === 'character.body.standard');
    const body = manifest.assets[bodyIndex];
    manifest.assets[bodyIndex] = {
      ...body,
      supportedPalettes: ['blue'],
      paletteVariants: { blue: 'character.body.standard.missing' },
    };

    expect(validateAssetManifest(manifest)).toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: 'unknown_palette_variant_asset',
        path: `assets[${bodyIndex}].paletteVariants.blue`,
      }),
    ]));
  });

  it('rejects palette variants that change compositing layer order or body type', async () => {
    const source = await placeholderAssetProvider.loadManifest();
    const manifest = cloneManifest(source) as AssetManifest & { assets: AssetDefinition[] };
    const body = manifest.assets.find(({ id }) => id === 'character.body.standard');
    if (!body) throw new Error('Missing body fixture.');
    manifest.assets.push({
      ...body,
      id: 'character.body.standard.green',
      bodyType: 'large',
      layerOrder: ['body'],
    });
    const bodyIndex = manifest.assets.findIndex(({ id }) => id === body.id);
    manifest.assets[bodyIndex] = {
      ...body,
      supportedPalettes: ['green'],
      paletteVariants: { green: 'character.body.standard.green' },
    };

    expect(validateAssetManifest(manifest)).toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: 'palette_variant_layer_mismatch',
        path: `assets[${bodyIndex}].paletteVariants.green`,
      }),
      expect.objectContaining({
        code: 'palette_variant_body_mismatch',
        path: `assets[${bodyIndex}].paletteVariants.green`,
      }),
    ]));
  });
});
