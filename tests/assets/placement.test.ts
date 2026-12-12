import { describe, expect, it } from '@jest/globals';
import {
  assetFrame,
  orderCharacterLayers,
  placeAsset,
  placeCharacterLayer,
  type CharacterLayer,
} from '../../src/assets/rendering/placement';
import { alternateAssetProvider, placeholderAssetProvider } from '../../src/assets/providers/builtInAssetProviders';
import type { AssetDefinition } from '../../src/assets/types';
import { validateAssetManifest } from '../../src/assets/validation/manifest';

function makeAsset(overrides: Partial<AssetDefinition> = {}): AssetDefinition {
  return {
    id: 'character.body.standard',
    category: 'character',
    texturePath: 'textures/character.png',
    dimensions: { width: 64, height: 64 },
    ...overrides,
  };
}

describe('asset placement helpers', () => {
  it('uses the declared frame when present', () => {
    const definition = makeAsset({ frame: { x: 4, y: 8, width: 20, height: 30 } });

    expect(assetFrame(definition)).toEqual({ x: 4, y: 8, width: 20, height: 30 });
  });

  it('uses the full texture when no frame is declared', () => {
    const definition = makeAsset({ dimensions: { width: 64, height: 48 } });

    expect(assetFrame(definition)).toEqual({ x: 0, y: 0, width: 64, height: 48 });
  });

  it('places an asset using frame size and its declared anchor', () => {
    const definition = makeAsset({
      frame: { x: 4, y: 8, width: 20, height: 30 },
      anchor: { x: 5, y: 7 },
    });

    expect(placeAsset(definition, { x: 100, y: 200 }, 2)).toEqual({
      source: { x: 4, y: 8, width: 20, height: 30 },
      x: 90,
      y: 186,
      width: 40,
      height: 60,
    });
  });

  it('uses the frame bottom-center when an asset has no anchor', () => {
    const definition = makeAsset({ frame: { x: 4, y: 8, width: 20, height: 30 } });

    expect(placeAsset(definition, { x: 100, y: 200 }, 2)).toEqual({
      source: { x: 4, y: 8, width: 20, height: 30 },
      x: 80,
      y: 140,
      width: 40,
      height: 60,
    });
  });

  it('places a character layer from the body anchor and layer offset', () => {
    const body = makeAsset({
      frame: { x: 4, y: 5, width: 24, height: 32 },
      anchor: { x: 8, y: 28 },
    });
    const layer = makeAsset({
      id: 'character.top.casual',
      frame: { x: 2, y: 3, width: 12, height: 8 },
      layerOffset: { x: 4, y: 6 },
    });

    expect(placeCharacterLayer(body, layer, { x: 100, y: 200 }, 2)).toEqual({
      source: { x: 2, y: 3, width: 12, height: 8 },
      x: 92,
      y: 156,
      width: 24,
      height: 16,
    });
  });

  it('orders layers by the manifest and preserves input order for equal or unlisted layers', () => {
    const body = makeAsset({ layerOrder: ['body', 'pants', 'top'] });
    const topFirst: CharacterLayer = { layer: 'top', definition: makeAsset({ id: 'character.top.first' }) };
    const accessoryFirst: CharacterLayer = {
      layer: 'accessory',
      definition: makeAsset({ id: 'character.accessory.first' }),
    };
    const pants: CharacterLayer = { layer: 'pants', definition: makeAsset({ id: 'character.pants.jeans' }) };
    const bodyLayer: CharacterLayer = { layer: 'body', definition: body };
    const accessorySecond: CharacterLayer = {
      layer: 'jewelry',
      definition: makeAsset({ id: 'character.jewelry.second' }),
    };
    const topSecond: CharacterLayer = { layer: 'top', definition: makeAsset({ id: 'character.top.second' }) };

    expect(
      orderCharacterLayers(body, [topFirst, accessoryFirst, pants, bodyLayer, accessorySecond, topSecond]),
    ).toEqual([bodyLayer, pants, topFirst, topSecond, accessoryFirst, accessorySecond]);
  });

  it('places placeholder front hair after the body and clothes while the alternate pack stays valid', async () => {
    const placeholder = await placeholderAssetProvider.loadManifest();
    const placeholderHair = placeholder.assets.find((asset) => asset.id === 'character.hair.short');
    const placeholderBody = placeholder.assets.find((asset) => asset.id === 'character.body.standard');
    const placeholderOrder = placeholderBody?.layerOrder ?? [];
    const placeholderFrontHairIndex = placeholderOrder.indexOf('front-hair');

    expect(placeholderHair?.layerOrder).toEqual(['front-hair']);
    expect(placeholderFrontHairIndex).toBeGreaterThan(placeholderOrder.indexOf('body'));
    for (const clothingLayer of ['pants', 'footwear', 'top']) {
      expect(placeholderFrontHairIndex).toBeGreaterThan(placeholderOrder.indexOf(clothingLayer));
    }

    const alternate = await alternateAssetProvider.loadManifest();
    const alternateHair = alternate.assets.find((asset) => asset.id === 'character.hair.short');
    const alternateBody = alternate.assets.find((asset) => asset.id === 'character.body.standard');
    const alternateOrder = alternateBody?.layerOrder ?? [];

    expect(validateAssetManifest(alternate)).toEqual([]);
    expect(alternateHair?.layerOrder).toEqual(['front-hair']);
    expect(alternateOrder).toEqual([
      'body', 'back-hair', 'pants', 'footwear', 'top', 'earrings', 'glasses', 'front-hair', 'accessory',
    ]);
  });
});
