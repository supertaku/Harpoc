import { describe, expect, it } from '@jest/globals';
import type { Appearance } from '../../src/contracts/appearance';
import {
  getAppearanceLayerOptions,
  getCharacterBodyOptions,
  getHairOptions,
  randomizeCharacterAppearance,
  resetCharacterAppearance,
} from '../../src/assets/customization/characterCatalog';
import { resolveAppearance } from '../../src/assets/customization/resolveAppearance';
import type { AnimationDirection, AssetManifest, AssetRectangle } from '../../src/assets/types';
import { validateAssetManifest } from '../../src/assets/validation/manifest';

function frameGrid(y: number): Record<AnimationDirection, readonly AssetRectangle[]> {
  const group = (index: number): readonly AssetRectangle[] => [
    { x: index * 16, y, width: 16, height: 32 },
  ];
  return {
    north: group(0),
    east: group(1),
    south: group(2),
    west: group(3),
  };
}

function premiumManifest(): AssetManifest {
  const animationFrames = {
    idle: frameGrid(0),
    walk: frameGrid(32),
  };
  return {
    schemaVersion: 1,
    pack: { id: 'limezu', version: 'test-fixture' },
    license: { name: 'Test fixture' },
    attribution: { creator: 'LimeZu', source: 'Test fixture' },
    layers: ['body', 'eyes', 'outfit', 'hair', 'accessory'],
    assets: [
      {
        id: 'character.body.adult-01',
        category: 'character',
        texturePath: 'characters/body-01.png',
        dimensions: { width: 64, height: 64 },
        anchor: { x: 8, y: 32 },
        bodyType: 'adult',
        layerOrder: ['body', 'eyes', 'outfit', 'hair', 'accessory'],
        animationFrames,
      },
      {
        id: 'character.body.adult-02',
        category: 'character',
        texturePath: 'characters/body-02.png',
        dimensions: { width: 64, height: 64 },
        anchor: { x: 8, y: 32 },
        bodyType: 'adult',
        layerOrder: ['body', 'eyes', 'outfit', 'hair', 'accessory'],
        animationFrames,
      },
      {
        id: 'character.eye.adult-01',
        category: 'character',
        texturePath: 'characters/eyes-01.png',
        dimensions: { width: 64, height: 64 },
        layerOrder: ['eyes'],
        compatibleBodyTypes: ['adult'],
        animationFrames,
      },
      {
        id: 'character.eye.child-01',
        category: 'character',
        texturePath: 'characters/eyes-child-01.png',
        dimensions: { width: 64, height: 64 },
        layerOrder: ['eyes'],
        compatibleBodyTypes: ['child'],
      },
      {
        id: 'character.outfit.adult-01',
        category: 'character',
        texturePath: 'characters/outfit-01.png',
        dimensions: { width: 64, height: 64 },
        layerOrder: ['outfit'],
        compatibleBodyTypes: ['adult'],
        animationFrames,
      },
      {
        id: 'character.outfit.adult-02',
        category: 'character',
        texturePath: 'characters/outfit-02.png',
        dimensions: { width: 64, height: 64 },
        layerOrder: ['outfit'],
        compatibleBodyTypes: ['adult'],
        animationFrames,
      },
      {
        id: 'character.hair.adult-01',
        category: 'character',
        texturePath: 'characters/hair-01.png',
        dimensions: { width: 64, height: 64 },
        layerOrder: ['hair'],
        compatibleBodyTypes: ['adult'],
        animationFrames,
      },
      {
        id: 'character.accessory.adult-01',
        category: 'character',
        texturePath: 'characters/accessory-01.png',
        dimensions: { width: 64, height: 64 },
        layerOrder: ['accessory'],
        compatibleBodyTypes: ['adult'],
        animationFrames,
      },
      {
        id: 'terrain.grass.default',
        category: 'terrain',
        texturePath: 'terrain/grass.png',
        dimensions: { width: 16, height: 16 },
      },
    ],
    characterCombinations: [
      {
        id: 'adult-default',
        bodyAssetId: 'character.body.adult-01',
        outfitAssetIds: ['character.eye.adult-01', 'character.outfit.adult-01'],
      },
    ],
    fallbacks: {
      default: 'terrain.grass.default',
      terrain: 'terrain.grass.default',
      character: 'character.body.adult-01',
    },
  };
}

const currentAppearance: Appearance = {
  id: 'resident-appearance',
  bodyAssetId: 'character.body.adult-01',
  topAssetId: 'character.top.casual',
  pantsAssetId: 'character.pants.jeans',
  footwearAssetId: 'character.footwear.sneakers',
  hairAssetIds: ['character.hair.adult-01'],
  accessoryAssetIds: ['character.accessory.adult-01'],
};

describe('premium character catalog', () => {
  it('offers adult bodies and only compatible declared part options', () => {
    const manifest = premiumManifest();

    expect(getCharacterBodyOptions(manifest).map(({ id }) => id)).toEqual([
      'character.body.adult-01',
      'character.body.adult-02',
    ]);
    expect(getAppearanceLayerOptions(manifest, 'eyes', 'adult', true).map(({ id }) => id)).toEqual([
      'character.eye.adult-01',
    ]);
    expect(getHairOptions(manifest, 'adult').map(({ id }) => id)).toEqual(['character.hair.adult-01']);
  });

  it('resets to a safe full outfit while preserving the resident appearance identity', () => {
    const manifest = premiumManifest();
    const reset = resetCharacterAppearance(manifest, {
      ...currentAppearance,
      bodyAssetId: 'character.body.adult-02',
      eyeAssetId: 'character.eye.child-01',
      outfitAssetId: 'character.outfit.adult-02',
    });

    expect(reset).toMatchObject({
      id: 'resident-appearance',
      bodyAssetId: 'character.body.adult-01',
      eyeAssetId: 'character.eye.adult-01',
      outfitAssetId: 'character.outfit.adult-01',
      hairAssetIds: [],
      accessoryAssetIds: [],
      paletteSelections: {},
    });
  });

  it('randomizes only compatible premium parts and resolves as one complete character', () => {
    const manifest = premiumManifest();
    const randomized = randomizeCharacterAppearance(manifest, currentAppearance, () => 0.9);

    expect(randomized.bodyAssetId).toBe('character.body.adult-02');
    expect(randomized.eyeAssetId).toBe('character.eye.adult-01');
    expect(randomized.outfitAssetId).toBe('character.outfit.adult-02');
    expect(resolveAppearance(randomized, manifest).issues).toEqual([]);
    expect(resolveAppearance(randomized, manifest).layers.map(({ layer }) => layer)).toEqual([
      'body', 'eyes', 'outfit', 'hair', 'accessory',
    ]);
  });

  it('validates animation frame rectangles within the selected texture', () => {
    const manifest = premiumManifest();
    expect(validateAssetManifest(manifest)).toEqual([]);

    const body = manifest.assets.find(({ id }) => id === 'character.body.adult-01');
    if (!body) throw new Error('Missing fixture body.');
    const invalid = {
      ...manifest,
      assets: manifest.assets.map((asset) => asset.id === body.id
        ? {
          ...asset,
          animationFrames: {
            idle: { south: [{ x: 60, y: 0, width: 16, height: 32 }] },
          },
        }
        : asset),
    };

    expect(validateAssetManifest(invalid)).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'animation_frame_out_of_bounds' }),
    ]));
  });
});
