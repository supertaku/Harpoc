import { describe, expect, it } from '@jest/globals';
import type { AnimationDefinition, AnimationDirection, AssetDefinition } from '../../src/assets/types';
import {
  resolveResidentAnimationFrames,
} from '../../src/engine/animation/residentAnimationFrames';

function asset(
  id: string,
  options: {
    category?: string;
    texturePath?: string;
    frame?: AssetDefinition['frame'];
    layerOrder?: readonly string[];
    layerOffset?: AssetDefinition['layerOffset'];
  } = {},
): AssetDefinition {
  return {
    id,
    category: options.category ?? 'character',
    texturePath: options.texturePath ?? `textures/${id}.png`,
    dimensions: { width: 16, height: 16 },
    ...(options.frame === undefined ? {} : { frame: options.frame }),
    ...(options.layerOrder === undefined ? {} : { layerOrder: options.layerOrder }),
    ...(options.layerOffset === undefined ? {} : { layerOffset: options.layerOffset }),
  };
}

function animation(
  state: 'idle' | 'walk',
  direction: AnimationDirection,
  frames: readonly string[],
  options: {
    duration?: number;
    layerFrames?: Readonly<Record<string, readonly string[]>>;
  } = {},
): AnimationDefinition {
  return {
    id: `animation.${state}.${direction}`,
    direction,
    frames,
    duration: options.duration ?? 100,
    loop: true,
    ...(options.layerFrames === undefined ? {} : { layerFrames: options.layerFrames }),
  };
}

function assetResolver(definitions: readonly AssetDefinition[]) {
  const byId = new Map(definitions.map((definition) => [definition.id, definition]));
  return (id: string) => byId.get(id);
}

describe('resolveResidentAnimationFrames', () => {
  const directions: readonly AnimationDirection[] = ['north', 'east', 'south', 'west'];

  it.each(directions)('resolves idle and walk frames facing %s', (direction) => {
    const idleId = `body.idle.${direction}`;
    const walkId = `body.walk.${direction}`;
    const resultFor = (state: 'idle' | 'walk') => resolveResidentAnimationFrames(
      [
        animation('idle', direction, [idleId]),
        animation('walk', direction, [walkId]),
      ],
      state,
      direction,
      0,
      assetResolver([asset(idleId, { layerOrder: ['body'] }), asset(walkId, { layerOrder: ['body'] })]),
    );

    expect(resultFor('idle')?.body.id).toBe(idleId);
    expect(resultFor('walk')?.body.id).toBe(walkId);
  });

  it('preserves M4-A directional idle and first-idle fallbacks for walking', () => {
    const animations = [
      animation('idle', 'north', ['body.idle.north']),
      animation('idle', 'west', ['body.idle.west']),
    ];
    const resolveAsset = assetResolver([
      asset('body.idle.north', { layerOrder: ['body'] }),
      asset('body.idle.west', { layerOrder: ['body'] }),
    ]);

    expect(resolveResidentAnimationFrames(animations, 'walk', 'west', 0, resolveAsset)?.selection)
      .toMatchObject({ animationId: 'animation.idle.west', assetId: 'body.idle.west' });
    expect(resolveResidentAnimationFrames(animations, 'walk', 'south', 0, resolveAsset)?.selection)
      .toMatchObject({ animationId: 'animation.idle.north', assetId: 'body.idle.north' });
    expect(resolveResidentAnimationFrames(
      [animation('walk', 'north', ['body.walk.north'])],
      'walk',
      'east',
      0,
      assetResolver([asset('body.walk.north', { layerOrder: ['body'] })]),
    )).toBeUndefined();
  });

  it('resolves synchronized body and layer frames with their own metadata', () => {
    const bodyFrame = asset('body.walk.1', {
      texturePath: 'textures/walk-body.png',
      frame: { x: 16, y: 32, width: 16, height: 32 },
      layerOrder: ['body', 'top', 'pants'],
    });
    const topFrame = asset('top.walk.1', {
      texturePath: 'textures/walk-top.png',
      frame: { x: 8, y: 4, width: 16, height: 12 },
      layerOrder: ['top'],
      layerOffset: { x: 1, y: 9 },
    });
    const pantsFrame = asset('pants.walk.1', {
      texturePath: 'textures/walk-pants.png',
      frame: { x: 24, y: 6, width: 16, height: 12 },
      layerOrder: ['pants'],
      layerOffset: { x: 0, y: 20 },
    });
    const result = resolveResidentAnimationFrames(
      [animation('walk', 'south', ['body.walk.0', 'body.walk.1'], {
        layerFrames: {
          top: ['top.walk.0', 'top.walk.1'],
          pants: ['pants.walk.0', 'pants.walk.1'],
        },
      })],
      'walk',
      'south',
      100,
      assetResolver([
        asset('body.walk.0', { layerOrder: ['body'] }),
        bodyFrame,
        asset('top.walk.0', { layerOrder: ['top'] }),
        topFrame,
        asset('pants.walk.0', { layerOrder: ['pants'] }),
        pantsFrame,
      ]),
    );

    expect(result?.selection).toMatchObject({ frameIndex: 1, assetId: 'body.walk.1' });
    expect(result?.body).toEqual(bodyFrame);
    expect(result?.layerDefinitions.get('top')).toEqual(topFrame);
    expect(result?.layerDefinitions.get('pants')).toEqual(pantsFrame);
  });

  it('leaves the animated layer map empty when a legacy idle has no layer frames', () => {
    const result = resolveResidentAnimationFrames(
      [animation('idle', 'south', ['character.body.standard'], { duration: 1000 })],
      'idle',
      'south',
      10_000,
      assetResolver([asset('character.body.standard', { layerOrder: ['body', 'top', 'pants'] })]),
    );

    expect(result?.body.id).toBe('character.body.standard');
    expect(result?.layerDefinitions.size).toBe(0);
  });

  it('returns no animated body for an absent or unusable selected frame', () => {
    expect(resolveResidentAnimationFrames([], 'idle', 'south', 0, () => undefined)).toBeUndefined();
    expect(resolveResidentAnimationFrames(
      [animation('walk', 'south', [])],
      'walk',
      'south',
      0,
      () => undefined,
    )).toBeUndefined();
    expect(resolveResidentAnimationFrames(
      [animation('idle', 'south', ['missing.body'])],
      'idle',
      'south',
      0,
      () => undefined,
    )).toBeUndefined();
    expect(resolveResidentAnimationFrames(
      [animation('idle', 'south', ['terrain.not-character'])],
      'idle',
      'south',
      0,
      assetResolver([asset('terrain.not-character', { category: 'terrain', layerOrder: ['body'] })]),
    )).toBeUndefined();
  });

  it('omits a synchronized layer whose resolved definition does not declare that layer', () => {
    const result = resolveResidentAnimationFrames(
      [animation('walk', 'east', ['body.walk'], {
        layerFrames: { top: ['pants.asset'] },
      })],
      'walk',
      'east',
      0,
      assetResolver([
        asset('body.walk', { layerOrder: ['body'] }),
        asset('pants.asset', { layerOrder: ['pants'] }),
      ]),
    );

    expect(result?.body.id).toBe('body.walk');
    expect(result?.layerDefinitions.has('top')).toBe(false);
  });
});
