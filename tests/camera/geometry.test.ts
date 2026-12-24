import { describe, expect, it } from '@jest/globals';
import { clampCamera, screenToWorld } from '../../src/engine/camera/geometry';

describe('camera geometry', () => {
  it('converts a screen point to the scene point under it', () => {
    expect(screenToWorld({ x: 51, y: 102 }, { translation: { x: 25, y: 110 }, zoom: 2 })).toEqual({ x: 13, y: -4 });
  });

  const zeroOriginBounds = { x: 0, y: 0, width: 100, height: 80 };
  const viewport = { width: 100, height: 80 };

  it('clamps the left edge', () => {
    const result = clampCamera({ translation: { x: 20, y: 0 }, zoom: 2 }, zeroOriginBounds, viewport);

    expect(result.zoom).toBe(2);
    expect(result.translation.x).toBeCloseTo(0);
    expect(result.translation.y).toBeCloseTo(0);
  });

  it('clamps the right edge', () => {
    const result = clampCamera({ translation: { x: -150, y: 0 }, zoom: 2 }, zeroOriginBounds, viewport);

    expect(result.zoom).toBe(2);
    expect(result.translation.x).toBe(-100);
    expect(result.translation.y).toBeCloseTo(0);
  });

  it('clamps the top edge', () => {
    const result = clampCamera({ translation: { x: 0, y: 20 }, zoom: 2 }, zeroOriginBounds, viewport);

    expect(result.zoom).toBe(2);
    expect(result.translation.x).toBeCloseTo(0);
    expect(result.translation.y).toBeCloseTo(0);
  });

  it('clamps the bottom edge', () => {
    const result = clampCamera({ translation: { x: 0, y: -150 }, zoom: 2 }, zeroOriginBounds, viewport);

    expect(result.zoom).toBe(2);
    expect(result.translation.x).toBeCloseTo(0);
    expect(result.translation.y).toBe(-80);
  });

  it('centers map axes that are smaller than the viewport', () => {
    const smallMap = { x: 10, y: 20, width: 40, height: 30 };
    const largeViewport = { width: 100, height: 100 };

    expect(
      clampCamera({ translation: { x: 500, y: -500 }, zoom: 2 }, smallMap, largeViewport),
    ).toEqual({ translation: { x: -10, y: -20 }, zoom: 2 });
  });

  it('clamps against nonzero map bounds origins', () => {
    const bounds = { x: 10, y: 20, width: 100, height: 80 };

    expect(
      clampCamera({ translation: { x: 100, y: 100 }, zoom: 2 }, bounds, viewport),
    ).toEqual({ translation: { x: -20, y: -40 }, zoom: 2 });
    expect(
      clampCamera({ translation: { x: -500, y: -500 }, zoom: 2 }, bounds, viewport),
    ).toEqual({ translation: { x: -120, y: -120 }, zoom: 2 });
  });
});
