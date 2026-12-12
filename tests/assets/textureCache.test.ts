import { describe, expect, it } from '@jest/globals';
import { TextureCache } from '../../src/assets/textureCache';

describe('TextureCache', () => {
  it('returns a cached value on a hit', () => {
    const cache = new TextureCache<object>(2);
    const texture = { source: 'grass' };
    cache.set('terrain.grass.default', texture);

    expect(cache.get('terrain.grass.default')).toBe(texture);
  });

  it('refreshes recency on a hit before evicting the least-recently-used entry', () => {
    const cache = new TextureCache<string>(2);
    cache.set('first', 'texture-1');
    cache.set('second', 'texture-2');
    cache.get('first');

    cache.set('third', 'texture-3');

    expect(cache.get('first')).toBe('texture-1');
    expect(cache.get('second')).toBeUndefined();
    expect(cache.get('third')).toBe('texture-3');
  });

  it('evicts entries beyond its configured capacity', () => {
    const cache = new TextureCache<string>(2);
    cache.set('first', 'texture-1');
    cache.set('second', 'texture-2');
    cache.set('third', 'texture-3');

    expect(cache.get('first')).toBeUndefined();
    expect(cache.get('second')).toBe('texture-2');
    expect(cache.get('third')).toBe('texture-3');
  });

  it('enforces the byte budget by evicting the least-recently-used entry', () => {
    const cache = new TextureCache<{ readonly bytes: number }>(4, 8, (value) => value.bytes);
    const first = { bytes: 3 };
    const second = { bytes: 3 };
    const third = { bytes: 5 };
    cache.set('first', first);
    cache.set('second', second);
    cache.get('first');

    cache.set('third', third);

    expect(cache.get('first')).toBe(first);
    expect(cache.get('second')).toBeUndefined();
    expect(cache.get('third')).toBe(third);
  });

  it('does not cache a single entry larger than the byte budget', () => {
    const cache = new TextureCache<{ readonly bytes: number }>(2, 10, (value) => value.bytes);
    const small = { bytes: 4 };
    cache.set('small', small);

    cache.set('too-large', { bytes: 11 });

    expect(cache.get('small')).toBe(small);
    expect(cache.get('too-large')).toBeUndefined();
  });
});
