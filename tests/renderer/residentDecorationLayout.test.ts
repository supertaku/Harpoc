import { describe, expect, it } from '@jest/globals';
import type { AssetDefinition } from '../../src/assets/types';
import { placeAsset } from '../../src/assets/rendering/placement';
import { residentDecorationLayout } from '../../src/engine/renderer/residentDecorationLayout';

describe('residentDecorationLayout', () => {
  it('keeps the badge and focused halo attached to a body with a non-default anchor', () => {
    const body: AssetDefinition = {
      id: 'character.body.offset-anchor',
      category: 'character',
      texturePath: 'characters/body.png',
      dimensions: { width: 32, height: 48 },
      anchor: { x: 8, y: 10 },
    };
    const placedBody = placeAsset(body, { x: 160, y: 200 }, 1);

    expect(placedBody).toEqual({
      source: { x: 0, y: 0, width: 32, height: 48 },
      x: 152,
      y: 190,
      width: 32,
      height: 48,
    });
    expect(residentDecorationLayout(placedBody, { x: 1.5, width: 24 }, true)).toEqual({
      badge: {
        x: 152,
        y: 178,
        width: 32,
        height: 10,
        textX: 154.5,
        textY: 185.5,
      },
      focusedHalo: {
        cx: 168,
        cy: 216.4,
        radius: 23.04,
      },
    });
  });
});
