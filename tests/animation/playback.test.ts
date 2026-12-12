import { describe, expect, it } from '@jest/globals';
import { selectAnimationFrame } from '../../src/engine/animation/playback';
import type { AnimationDefinition, AnimationDirection } from '../../src/assets/types';

function animation(
  state: 'idle' | 'walk',
  direction: AnimationDirection,
  frames: readonly string[],
  duration = 100,
  loop = true,
  layerFrames?: Readonly<Record<string, readonly string[]>>,
): AnimationDefinition {
  return {
    id: `animation.${state}.${direction}`,
    direction,
    frames,
    duration,
    loop,
    ...(layerFrames === undefined ? {} : { layerFrames }),
  };
}

describe('selectAnimationFrame', () => {
  it('selects frames according to elapsed frame duration', () => {
    const walk = animation('walk', 'south', ['body.walk.0', 'body.walk.1', 'body.walk.2']);

    expect(selectAnimationFrame([walk], 'walk', 'south', 0)).toMatchObject({
      frameIndex: 0,
      assetId: 'body.walk.0',
      completed: false,
    });
    expect(selectAnimationFrame([walk], 'walk', 'south', 99)).toMatchObject({ frameIndex: 0 });
    expect(selectAnimationFrame([walk], 'walk', 'south', 100)).toMatchObject({
      frameIndex: 1,
      assetId: 'body.walk.1',
    });
    expect(selectAnimationFrame([walk], 'walk', 'south', 200)).toMatchObject({
      frameIndex: 2,
      assetId: 'body.walk.2',
    });
  });

  it('wraps at the exact loop boundary', () => {
    const walk = animation('walk', 'east', ['body.0', 'body.1', 'body.2']);

    expect(selectAnimationFrame([walk], 'walk', 'east', 299)?.frameIndex).toBe(2);
    expect(selectAnimationFrame([walk], 'walk', 'east', 300)).toMatchObject({
      frameIndex: 0,
      assetId: 'body.0',
      completed: false,
    });
  });

  it('holds the last frame and marks one-shot playback complete', () => {
    const walk = animation('walk', 'north', ['body.0', 'body.1', 'body.2'], 100, false);

    expect(selectAnimationFrame([walk], 'walk', 'north', 299)).toMatchObject({
      frameIndex: 2,
      assetId: 'body.2',
      completed: false,
    });
    expect(selectAnimationFrame([walk], 'walk', 'north', 300)).toMatchObject({
      frameIndex: 2,
      assetId: 'body.2',
      completed: true,
    });
    expect(selectAnimationFrame([walk], 'walk', 'north', 900)?.completed).toBe(true);
  });

  it('selects the requested direction for all four directions', () => {
    const directions: readonly AnimationDirection[] = ['north', 'east', 'south', 'west'];
    const animations = directions.map((direction) =>
      animation('idle', direction, [`body.idle.${direction}`]),
    );

    expect(
      directions.map((direction) =>
        selectAnimationFrame(animations, 'idle', direction, 0)?.animationId,
      ),
    ).toEqual([
      'animation.idle.north',
      'animation.idle.east',
      'animation.idle.south',
      'animation.idle.west',
    ]);
  });

  it('keeps one-frame legacy idle animations valid without layer frames', () => {
    const legacyIdle = animation('idle', 'south', ['character.body.standard'], 1000);

    expect(selectAnimationFrame([legacyIdle], 'idle', 'south', 10_000)).toEqual({
      animationId: 'animation.idle.south',
      frameIndex: 0,
      assetId: 'character.body.standard',
      layerAssetIds: {},
      completed: false,
    });
  });

  it('falls back to directional idle, then the first idle, when a requested animation is missing', () => {
    const northIdle = animation('idle', 'north', ['body.idle.north']);
    const westIdle = animation('idle', 'west', ['body.idle.west']);
    const idles = [northIdle, westIdle];

    expect(selectAnimationFrame(idles, 'walk', 'west', 0)).toMatchObject({
      animationId: 'animation.idle.west',
      assetId: 'body.idle.west',
    });
    expect(selectAnimationFrame(idles, 'walk', 'south', 0)).toMatchObject({
      animationId: 'animation.idle.north',
      assetId: 'body.idle.north',
    });
    expect(selectAnimationFrame([animation('walk', 'north', ['body.walk'])], 'walk', 'east', 0)).toBeUndefined();
  });

  it('selects synchronized layer frames at the body frame index', () => {
    const walk = animation(
      'walk',
      'south',
      ['body.0', 'body.1', 'body.2'],
      100,
      true,
      {
        top: ['top.0', 'top.1', 'top.2'],
        pants: ['pants.0', 'pants.1', 'pants.2'],
      },
    );

    expect(selectAnimationFrame([walk], 'walk', 'south', 150)).toEqual({
      animationId: 'animation.walk.south',
      frameIndex: 1,
      assetId: 'body.1',
      layerAssetIds: { top: 'top.1', pants: 'pants.1' },
      completed: false,
    });
  });

  it('treats negative and non-finite elapsed times as the first frame', () => {
    const idle = animation('idle', 'east', ['body.0', 'body.1']);

    for (const elapsed of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(selectAnimationFrame([idle], 'idle', 'east', elapsed)?.frameIndex).toBe(0);
    }
  });

  it('selects a valid frame for finite extreme elapsed time and duration', () => {
    const walk = animation(
      'walk',
      'south',
      ['character.body.standard', 'character.body.alternate'],
      Number.MIN_VALUE,
    );
    const selection = selectAnimationFrame([walk], 'walk', 'south', Number.MAX_VALUE);

    expect(selection).toBeDefined();
    if (!selection) throw new Error('Expected an animation frame selection.');
    expect(Number.isInteger(selection.frameIndex)).toBe(true);
    expect(selection.frameIndex).toBeGreaterThanOrEqual(0);
    expect(selection.frameIndex).toBeLessThan(walk.frames.length);
    expect(walk.frames[selection.frameIndex]).toBe(selection.assetId);
  });
});
