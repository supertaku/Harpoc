import { describe, expect, it } from '@jest/globals';
import { appearancePreviewSpriteKey } from '../../../src/features/customization/appearancePreviewCache';

describe('appearance preview sprite identity', () => {
  it('changes when provider, layer, or texture changes', () => {
    const key = appearancePreviewSpriteKey('limezu', 'hair', 'characters/adult/hair/style-01.png');

    expect(appearancePreviewSpriteKey('limezu', 'hair', 'characters/adult/hair/style-01.png')).toBe(key);
    expect(appearancePreviewSpriteKey('alternate', 'hair', 'characters/adult/hair/style-01.png')).not.toBe(key);
    expect(appearancePreviewSpriteKey('limezu', 'accessory', 'characters/adult/hair/style-01.png')).not.toBe(key);
    expect(appearancePreviewSpriteKey('limezu', 'hair', 'characters/adult/hair/style-02.png')).not.toBe(key);
  });
});
