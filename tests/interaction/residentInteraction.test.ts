import { describe, expect, it } from '@jest/globals';
import { placeholderAssetProvider } from '../../src/assets/providers/builtInAssetProviders';
import type { Vector2 } from '../../src/contracts/world';
import type { CameraState } from '../../src/contracts/world-map';
import {
  beginResidentDrag,
  cancelResidentDrag,
  createResidentInteractionState,
  finishResidentDrag,
  hitTestResident,
  moveResidentDrag,
  residentHitBoundsForAsset,
  type ResidentInteractionTarget,
} from '../../src/engine/interaction/residentInteraction';
import type { NavigationGrid } from '../../src/engine/pathfinding/navigationGrid';

const identityCamera: CameraState = { translation: { x: 0, y: 0 }, zoom: 1 };

function target(
  id: string,
  x: number,
  y: number,
  hitBounds: ResidentInteractionTarget['hitBounds'] = { x: -5, y: -10, width: 10, height: 10 },
): ResidentInteractionTarget {
  return { id, position: { x, y }, hitBounds };
}

function grid(blocked: readonly boolean[] = Array(16).fill(false)): NavigationGrid {
  return {
    columns: 4,
    rows: 4,
    tileSize: { x: 10, y: 10 },
    origin: { x: 0, y: 0 },
    blocked,
  };
}

describe('resident interaction', () => {
  it('derives anchor-relative hit bounds from the manifest frame and collision bounds', () => {
    const body = placeholderAssetProvider.resolveAsset('character.body.standard');
    const tree = placeholderAssetProvider.resolveAsset('prop.tree.oak');

    expect(body).toBeDefined();
    expect(tree).toBeDefined();
    expect(residentHitBoundsForAsset(body!)).toEqual({ x: -8, y: -30, width: 16, height: 32 });
    expect(residentHitBoundsForAsset(tree!, 2)).toEqual({ x: -16, y: -16, width: 32, height: 20 });
  });

  it('keeps atlas frame origins out of resident hit bounds', () => {
    const adultBody = {
      id: 'character.body.adult-tone-01',
      category: 'character',
      texturePath: 'characters/adult/body/tone-01.png',
      dimensions: { width: 384, height: 64 },
      frame: { x: 288, y: 0, width: 16, height: 32 },
      anchor: { x: 8, y: 32 },
    };
    const bounds = residentHitBoundsForAsset(adultBody);
    const resident = target('adult-resident', 40, 40, bounds);

    expect(bounds).toEqual({ x: -8, y: -32, width: 16, height: 32 });
    expect(hitTestResident({ x: 40, y: 24 }, identityCamera, [resident])).toBe('adult-resident');
  });

  it('hit-tests through the inverse camera transform and ignores misses', () => {
    const camera: CameraState = { translation: { x: 100, y: 50 }, zoom: 2 };
    const residents = [target('resident-a', 10, 10)];

    expect(hitTestResident({ x: 116, y: 66 }, camera, residents)).toBe('resident-a');
    expect(hitTestResident({ x: 140, y: 90 }, camera, residents)).toBeNull();
  });

  it('selects the nearest overlapping resident and breaks equal distances by stable ID', () => {
    const broadBounds = { x: -20, y: -20, width: 40, height: 40 };
    const residents = [
      target('z-resident', 12, 10, broadBounds),
      target('a-resident', 8, 10, broadBounds),
      target('far-resident', 18, 10, broadBounds),
    ];

    expect(hitTestResident({ x: 10, y: 10 }, identityCamera, residents)).toBe('a-resident');
  });

  it('starts a drag only on a resident and retains selection on a miss', () => {
    const initial = createResidentInteractionState('resident-kept');
    const residents = [target('resident-a', 10, 10)];

    expect(beginResidentDrag(initial, { x: 50, y: 50 }, identityCamera, residents)).toBe(initial);

    const selected = beginResidentDrag(initial, { x: 10, y: 5 }, identityCamera, residents);
    expect(selected).toMatchObject({ selectedResidentId: 'resident-a', drag: { residentId: 'resident-a' } });
  });

  it('preserves the grabbed point while the resident moves under a translated, zoomed camera', () => {
    const camera: CameraState = { translation: { x: 100, y: 50 }, zoom: 2 };
    const selected = beginResidentDrag(
      createResidentInteractionState(),
      { x: 116, y: 66 },
      camera,
      [target('resident-a', 10, 10)],
    );

    const moved = moveResidentDrag(selected, { x: 140, y: 90 }, camera);
    expect(moved.drag?.position).toEqual({ x: 22, y: 22 });
    expect(selected.drag?.position).toEqual({ x: 10, y: 10 });
  });

  it('commits a valid drop at the destination walkable tile center and keeps selection', () => {
    const selected = beginResidentDrag(
      createResidentInteractionState(),
      { x: 15, y: 15 },
      identityCamera,
      [target('resident-a', 15, 15, { x: -2, y: -2, width: 4, height: 4 })],
    );

    const result = finishResidentDrag(selected, { x: 26, y: 36 }, identityCamera, grid());
    expect(result).toEqual({
      state: { selectedResidentId: 'resident-a', drag: null },
      positionUpdate: { residentId: 'resident-a', position: { x: 25, y: 35 } },
      committed: true,
    });
  });

  function expectInvalidDropRecovery(dropPoint: Vector2, navigationGrid: NavigationGrid): void {
    const selected = beginResidentDrag(
      createResidentInteractionState(),
      { x: 15, y: 15 },
      identityCamera,
      [target('resident-a', 15, 15, { x: -2, y: -2, width: 4, height: 4 })],
    );

    const result = finishResidentDrag(selected, dropPoint, identityCamera, navigationGrid);
    expect(result.committed).toBe(false);
    expect(result.positionUpdate).toEqual({ residentId: 'resident-a', position: { x: 15, y: 15 } });
    expect(result.state).toEqual({ selectedResidentId: 'resident-a', drag: null });
  }

  it('restores the drag start when the destination cell is blocked', () => {
    expectInvalidDropRecovery(
      { x: 25, y: 15 },
      grid([false, false, false, false, false, false, true, false, ...Array(8).fill(false)]),
    );
  });

  it('restores the drag start when the destination is outside the navigation grid', () => {
    expectInvalidDropRecovery({ x: 45, y: 15 }, grid());
  });

  it('cancels temporary movement without clearing selection or committing a new position', () => {
    const selected = beginResidentDrag(
      createResidentInteractionState(),
      { x: 15, y: 15 },
      identityCamera,
      [target('resident-a', 15, 15, { x: -2, y: -2, width: 4, height: 4 })],
    );
    const moved = moveResidentDrag(selected, { x: 35, y: 35 }, identityCamera);

    expect(cancelResidentDrag(moved)).toEqual({ selectedResidentId: 'resident-a', drag: null });
  });

  it('fails closed for a non-invertible camera or non-finite pointer', () => {
    const residents = [target('resident-a', 10, 10)];
    const initial = createResidentInteractionState();
    const invalidCamera: CameraState = { translation: { x: 0, y: 0 }, zoom: 0 };

    expect(hitTestResident({ x: 10, y: 10 }, invalidCamera, residents)).toBeNull();
    expect(hitTestResident({ x: Number.NaN, y: 10 }, identityCamera, residents)).toBeNull();
    expect(beginResidentDrag(initial, { x: 10, y: 10 }, invalidCamera, residents)).toBe(initial);
  });
});
