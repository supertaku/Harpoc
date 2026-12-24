import type { CameraState, CameraViewport, WorldBounds } from '../../contracts/camera';
import type { Vector2 } from '../../contracts/world';

/** Convert screen layout pixels to a scene point. Camera zoom must be positive. */
export function screenToWorld(screenPoint: Vector2, camera: CameraState): Vector2 {
  'worklet';
  return {
    x: (screenPoint.x - camera.translation.x) / camera.zoom,
    y: (screenPoint.y - camera.translation.y) / camera.zoom,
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
