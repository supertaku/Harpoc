import { describe, expect, it } from '@jest/globals';
import { createHash } from 'node:crypto';
import { appearance, pack } from '../../src/features/pocket/wardrobe';
import { newLook, wardrobe } from '../../src/features/pocket/model';

const looks = (from: number, count: number) => Array.from({ length: count }, (_, i) => appearance(from + i)!);

(pack ? describe : describe.skip)('what characters wear', () => {
  it('never changes someone who already moved in', () => {
    const saved = [...looks(0, 60), ...looks(1200, 60), ...looks(10_000, 200), ...looks(900_000, 80)];
    const parts = saved.map((look) => [look.bodyAssetId, look.eyeAssetId, look.outfitAssetId, look.hairAssetIds, look.accessoryAssetIds]);
    expect(createHash('sha256').update(JSON.stringify(parts)).digest('hex')).toMatchInlineSnapshot(`"f921fe977a705d76d3ec4960e40452aee4db65fecf33fc81bb784e136e5069be"`);
  });
  it('gives new characters natural faces and far more variety', () => {
    const fresh = looks(wardrobe, 400);
    expect(fresh.filter((look) => /-0[89]$/.test(look.bodyAssetId))).toEqual([]);
    expect(new Set(fresh.map((look) => look.hairAssetIds?.[0])).size).toBeGreaterThan(80);
    expect(new Set(fresh.map((look) => look.outfitAssetId)).size).toBeGreaterThan(60);
    expect(newLook()).toBeGreaterThanOrEqual(wardrobe);
  });
});
