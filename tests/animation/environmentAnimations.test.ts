import { describe, expect, it } from '@jest/globals';
import { ENVIRONMENT_ANIMATIONS } from '../../src/engine/animation/environmentAnimations';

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
});
