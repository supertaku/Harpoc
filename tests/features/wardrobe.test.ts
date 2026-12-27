import { describe, expect, it } from '@jest/globals';
import { createHash } from 'node:crypto';
import { appearance, pack } from '../../src/features/pocket/wardrobe';
import { isNew, labTheme, newcomer, newLook, wardrobe } from '../../src/features/pocket/model';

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
  it('dresses newcomers in one bright outfit nobody else gets by chance', () => {
    const uniform = appearance(newcomer)!;
    // New means still waiting in the lab, in whatever clothes.
    const rooms = [{ name: 'Home', theme: 14 }, { name: 'New arrivals', theme: labTheme }];
    expect(isNew({ space: 1 }, rooms)).toBe(true);
    expect(isNew({ space: 0 }, rooms)).toBe(false);
    expect(newcomer).toBeLessThan(wardrobe);
    const parts = new Set(pack!.assets.map(({ id }) => id));
    expect([uniform.bodyAssetId, uniform.outfitAssetId, ...uniform.accessoryAssetIds ?? []].every((id) => parts.has(id!))).toBe(true);
    const same = looks(wardrobe, 400).filter((look) => look.outfitAssetId === uniform.outfitAssetId && look.accessoryAssetIds?.[0] === uniform.accessoryAssetIds![0]);
    expect(same.length).toBeLessThan(5);
  });
});
