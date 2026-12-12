import { describe, expect, it } from '@jest/globals';
import {
  ENVIRONMENT_ANIMATIONS,
  environmentAnimationFrameIndex,
  environmentRectangleIntersectsViewport,
  shouldRunEnvironmentAnimation,
} from '../../src/engine/animation/environmentAnimations';

describe('environment animation metadata', () => {
  it('maps the wall candle to its three verified 16×32 frames at 100 ms each', () => {
    const animation = ENVIRONMENT_ANIMATIONS['environment.wall-candle'];
    expect(animation).toMatchObject({ assetId: 'environment.candle.wall.sheet', frameDurationMs: 100 });
    expect(animation?.frames).toEqual([
      { x: 0, y: 0, width: 16, height: 32 },
      { x: 16, y: 0, width: 16, height: 32 },
      { x: 32, y: 0, width: 16, height: 32 },
    ]);
  });

  it('loops through frames at the source GIF timing and resets for reduced motion', () => {
    expect(environmentAnimationFrameIndex(0, 100, 3)).toBe(0);
    expect(environmentAnimationFrameIndex(99, 100, 3)).toBe(0);
    expect(environmentAnimationFrameIndex(100, 100, 3)).toBe(1);
    expect(environmentAnimationFrameIndex(299, 100, 3)).toBe(2);
    expect(environmentAnimationFrameIndex(300, 100, 3)).toBe(0);
    expect(environmentAnimationFrameIndex(200, 100, 3, true)).toBe(0);
  });

  it('runs only while active, on-screen, and motion is allowed', () => {
    expect(shouldRunEnvironmentAnimation(true, true, false)).toBe(true);
    expect(shouldRunEnvironmentAnimation(false, true, false)).toBe(false);
    expect(shouldRunEnvironmentAnimation(true, false, false)).toBe(false);
    expect(shouldRunEnvironmentAnimation(true, true, true)).toBe(false);
  });

  it('uses the live camera transform to stop the loop as the rectangle leaves the viewport', () => {
    const rectangle = { x: 104, y: 0, width: 16, height: 32 };
    const viewport = { width: 224, height: 192 };
    expect(environmentRectangleIntersectsViewport({ zoom: 1, translation: { x: 0, y: 0 } }, viewport, rectangle))
      .toBe(true);
    expect(environmentRectangleIntersectsViewport({ zoom: 1, translation: { x: -140, y: 0 } }, viewport, rectangle))
      .toBe(false);
    expect(environmentRectangleIntersectsViewport({ zoom: 2, translation: { x: -200, y: 0 } }, viewport, rectangle))
      .toBe(true);
  });
});
