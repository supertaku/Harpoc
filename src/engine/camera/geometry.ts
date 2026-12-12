import type { CameraState, CameraViewport, WorldBounds } from '../../contracts/world-map';
import type { Vector2 } from '../../contracts/world';

/** Fit the destination across the shorter screen axis, staying in the detailed renderer. */
export function districtZoom(viewport: CameraViewport, spanInTiles: number): number {
  return clampZoom(Math.min(viewport.width, viewport.height) / (spanInTiles * 16), 0.72, 1.55);
}

/** Convert a Tiled map point to screen layout pixels. */
export function worldToScreen(worldPoint: Vector2, camera: CameraState): Vector2 {
  return {
    x: worldPoint.x * camera.zoom + camera.translation.x,
    y: worldPoint.y * camera.zoom + camera.translation.y,
  };
}

/** Convert screen layout pixels to a Tiled map point. Camera zoom must be positive. */
export function screenToWorld(screenPoint: Vector2, camera: CameraState): Vector2 {
  'worklet';
  return {
    x: (screenPoint.x - camera.translation.x) / camera.zoom,
    y: (screenPoint.y - camera.translation.y) / camera.zoom,
  };
}

/** Keep a requested zoom within the inclusive limits supplied by the caller. */
export function clampZoom(zoom: number, minZoom: number, maxZoom: number): number {
  return Math.min(maxZoom, Math.max(minZoom, zoom));
}

/**
 * Change zoom while keeping the world point under `screenPoint` fixed there.
 * `minZoom` must be positive so the resulting camera can be inverted.
 */
export function zoomAtPoint(
  camera: CameraState,
  screenPoint: Vector2,
  requestedZoom: number,
  minZoom: number,
  maxZoom: number,
): CameraState {
  const focalWorldPoint = screenToWorld(screenPoint, camera);
  const zoom = clampZoom(requestedZoom, minZoom, maxZoom);

  return {
    zoom,
    translation: {
      x: screenPoint.x - focalWorldPoint.x * zoom,
      y: screenPoint.y - focalWorldPoint.y * zoom,
    },
  };
}

/**
 * Clamp camera translation so the map cannot expose space beyond its bounds.
 * If a scaled map axis fits inside the viewport, that axis is centered.
 */
export function clampCamera(
  camera: CameraState,
  bounds: WorldBounds,
  viewport: CameraViewport,
): CameraState {
  return {
    zoom: camera.zoom,
    translation: {
      x: clampAxis(camera.translation.x, bounds.x, bounds.width, viewport.width, camera.zoom),
      y: clampAxis(camera.translation.y, bounds.y, bounds.height, viewport.height, camera.zoom),
    },
  };
}

/** Center a world point in the viewport at the camera's current zoom. */
export function centerOnWorldPoint(
  worldPoint: Vector2,
  camera: CameraState,
  viewport: CameraViewport,
): CameraState {
  return {
    zoom: camera.zoom,
    translation: {
      x: viewport.width / 2 - worldPoint.x * camera.zoom,
      y: viewport.height / 2 - worldPoint.y * camera.zoom,
    },
  };
}

function clampAxis(
  translation: number,
  boundsOrigin: number,
  boundsExtent: number,
  viewportExtent: number,
  zoom: number,
): number {
  const scaledExtent = boundsExtent * zoom;

  if (scaledExtent <= viewportExtent) {
    return viewportExtent / 2 - (boundsOrigin + boundsExtent / 2) * zoom;
  }

  const minTranslation = viewportExtent - (boundsOrigin + boundsExtent) * zoom;
  const maxTranslation = -boundsOrigin * zoom;
  return Math.min(maxTranslation, Math.max(minTranslation, translation));
}
