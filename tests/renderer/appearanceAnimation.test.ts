import { describe, expect, it } from '@jest/globals';
import type { CharacterLayer } from '../../src/assets/rendering/placement';
import type { AssetDefinition } from '../../src/assets/types';
import type { ResolvedResidentAnimation } from '../../src/engine/animation/residentAnimationFrames';
import { applyMatchingAnimationLayers } from '../../src/engine/renderer/appearanceAnimation';

function definition(id: string, animationFrames?: AssetDefinition['animationFrames']): AssetDefinition {
  return {
    id,
    category: 'character',
    texturePath: `${id}.png`,
    dimensions: { width: 384, height: 64 },
    frame: { x: 288, y: 0, width: 16, height: 32 },
    layerOrder: ['body'],
    animationFrames,
  };
}

function animation(frameIndex: number, body: AssetDefinition): ResolvedResidentAnimation {
  return {
    selection: {
      animationId: 'animation.walk.east',
      frameIndex,
      assetId: body.id,
      layerAssetIds: {},
      completed: false,
    },
    body,
    layerDefinitions: new Map(),
  };
}

describe('applyMatchingAnimationLayers', () => {
  it('uses the selected adult sheet frame for every compatible composed part', () => {
    const animationFrames: AssetDefinition['animationFrames'] = {
      idle: { east: [{ x: 0, y: 0, width: 16, height: 32 }] },
      walk: { east: [
        { x: 0, y: 32, width: 16, height: 32 },
        { x: 16, y: 32, width: 16, height: 32 },
        { x: 32, y: 32, width: 16, height: 32 },
      ] },
    };
    const layers: readonly CharacterLayer[] = [
      { layer: 'body', definition: definition('character.body.adult-01', animationFrames) },
      { layer: 'eyes', definition: definition('character.eye.adult-01', animationFrames) },
      { layer: 'outfit', definition: definition('character.outfit.adult-01', animationFrames) },
    ];

    const result = applyMatchingAnimationLayers(layers, animation(2, layers[0]!.definition));

    expect(result.map(({ definition: asset }) => asset.id)).toEqual(layers.map(({ definition: asset }) => asset.id));
    expect(result.map(({ definition: asset }) => asset.frame)).toEqual([
      { x: 32, y: 32, width: 16, height: 32 },
      { x: 32, y: 32, width: 16, height: 32 },
      { x: 32, y: 32, width: 16, height: 32 },
    ]);
  });

  it('keeps the whole composition static if one selected part lacks the requested frame', () => {
    const frames: AssetDefinition['animationFrames'] = {
      walk: { east: [{ x: 0, y: 32, width: 16, height: 32 }] },
    };
    const layers: readonly CharacterLayer[] = [
      { layer: 'body', definition: definition('character.body.adult-01', frames) },
      { layer: 'outfit', definition: definition('character.outfit.adult-01') },
    ];

    expect(applyMatchingAnimationLayers(layers, animation(0, layers[0]!.definition))).toBe(layers);
  });

  it('retains the existing built-in animation frame replacement path', () => {
    const layers: readonly CharacterLayer[] = [
      { layer: 'body', definition: definition('character.body.standard') },
    ];
    const animatedBody = definition('character.animation.body.walk.east.f0');

    const result = applyMatchingAnimationLayers(layers, animation(0, animatedBody));

    expect(result[0]?.definition.id).toBe(animatedBody.id);
  });
});
