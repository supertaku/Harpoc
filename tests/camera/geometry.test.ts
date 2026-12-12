import { describe, expect, it } from '@jest/globals';
import {
  centerOnWorldPoint,
  clampCamera,
  clampZoom,
  screenToWorld,
  worldToScreen,
  zoomAtPoint,
} from '../../src/engine/camera/geometry';

describe('camera geometry', () => {
  it('round-trips points between world and screen coordinates', () => {
    const camera = { translation: { x: 25, y: 110 }, zoom: 2 };
    const worldPoint = { x: 13, y: -4 };

    const screenPoint = worldToScreen(worldPoint, camera);

    expect(screenPoint).toEqual({ x: 51, y: 102 });
    expect(screenToWorld(screenPoint, camera)).toEqual(worldPoint);
  });

  it('keeps the focal world point fixed during an in-range zoom', () => {
    const camera = { translation: { x: 10, y: -20 }, zoom: 1 };
    const focalScreenPoint = { x: 50, y: 60 };
    const focalWorldPoint = screenToWorld(focalScreenPoint, camera);

    const zoomedCamera = zoomAtPoint(camera, focalScreenPoint, 2, 0.5, 3);

    expect(zoomedCamera).toEqual({ zoom: 2, translation: { x: -30, y: -100 } });
    expect(worldToScreen(focalWorldPoint, zoomedCamera)).toEqual(focalScreenPoint);
  });

  it('keeps the focal world point fixed when the requested zoom is clamped', () => {
    const camera = { translation: { x: 10, y: -20 }, zoom: 1 };
    const focalScreenPoint = { x: 50, y: 60 };
    const focalWorldPoint = screenToWorld(focalScreenPoint, camera);

    const zoomedCamera = zoomAtPoint(camera, focalScreenPoint, 8, 0.5, 3);

    expect(zoomedCamera.zoom).toBe(3);
    expect(worldToScreen(focalWorldPoint, zoomedCamera)).toEqual(focalScreenPoint);
  });

  it('clamps zoom to the inclusive minimum and maximum', () => {
    expect(clampZoom(0.25, 0.5, 4)).toBe(0.5);
    expect(clampZoom(2, 0.5, 4)).toBe(2);
    expect(clampZoom(8, 0.5, 4)).toBe(4);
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

  it('centers a world point in the viewport at the current zoom', () => {
    const camera = { translation: { x: 7, y: -3 }, zoom: 2 };

    expect(centerOnWorldPoint({ x: 20, y: 10 }, camera, { width: 200, height: 100 })).toEqual({
      zoom: 2,
      translation: { x: 60, y: 30 },
    });
  });
});
