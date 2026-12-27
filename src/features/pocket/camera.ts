import type { Vector2, Direction } from '../../contracts/world';
import type { CameraState, CameraViewport } from '../../contracts/camera';
import { clampCamera, screenToWorld } from '../../engine/camera/geometry';

export const closest = 2.35;
/** A place fills the screen, so there is nothing to see further away. Closer up it can be moved around, never past its edges. */
export function boundCamera(viewport: CameraViewport, zoom: number, translation: Vector2) {
  return clampCamera({ zoom: Math.max(1, Math.min(closest, zoom)), translation }, { x: 0, y: 0, ...viewport }, viewport);
}

export function pinchStart(camera: CameraState, a: Vector2, b: Vector2) {
  return {
    anchor: screenToWorld({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, camera),
    span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    zoom: camera.zoom,
  };
}

export function pinchCamera(viewport: CameraViewport, start: ReturnType<typeof pinchStart>, a: Vector2, b: Vector2) {
  const requested = (start.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / start.span;
  const { zoom } = boundCamera(viewport, requested, { x: 0, y: 0 });
  return boundCamera(viewport, zoom, {
    x: (a.x + b.x) / 2 - start.anchor.x * zoom,
    y: (a.y + b.y) / 2 - start.anchor.y * zoom,
  });
}

/** Which way a swipe leads. A quick flick may be short. */
export function swipeTo({ x, y }: Vector2, ms: number): Direction | undefined {
  if (Math.max(Math.abs(x), Math.abs(y)) < (ms < 260 ? 34 : 64)) return;
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'west' : 'east') : y > 0 ? 'north' : 'south';
}
