import type { Vector2, Direction } from '../../contracts/world';
import type { CameraState, CameraViewport } from '../../contracts/world-map';
import { clampCamera, screenToWorld } from '../../engine/camera/geometry';
import { clamp } from './geography';

// A room only shows what is inside its walls: `room` is its top and bottom as fractions of the scene.
export type Frame = { scene: CameraViewport; viewport: CameraViewport; room?: readonly [number, number] };
export function boundCamera({ scene, viewport, room }: Frame, zoom: number, translation: Vector2) {
  const [top, bottom] = room ?? [0, 1];
  const height = scene.height * (bottom - top);
  const fit = room ? Math.max(0.72, viewport.width / scene.width, viewport.height / height)
    : Math.min(viewport.width / scene.width, viewport.height / scene.height, 0.72);
  return clampCamera(
    { zoom: clamp(zoom, fit, 2.35), translation },
    { x: 0, y: scene.height * top, width: scene.width, height },
    viewport,
  );
}

export function pinchStart(camera: CameraState, a: Vector2, b: Vector2) {
  return {
    anchor: screenToWorld({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, camera),
    span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    zoom: camera.zoom,
  };
}

export function pinchCamera(frame: Frame, start: ReturnType<typeof pinchStart>, a: Vector2, b: Vector2) {
  const requested = (start.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / start.span;
  const { zoom } = boundCamera(frame, requested, { x: 0, y: 0 });
  return boundCamera(frame, zoom, {
    x: (a.x + b.x) / 2 - start.anchor.x * zoom,
    y: (a.y + b.y) / 2 - start.anchor.y * zoom,
  });
}

export const holdMs = 1050;
type Edge = { dir: Direction; peak: number };
export function edgeIntent({ x, y }: Vector2, previous?: Edge): Edge | undefined {
  const horizontal = Math.abs(x) > Math.abs(y);
  const dir = horizontal ? (x > 0 ? 'west' : 'east') : y > 0 ? 'north' : 'south';
  const distance = Math.max(Math.abs(x), Math.abs(y));
  if (distance < 32) return;
  if (previous?.dir === dir && previous.peak - distance > 14) return;
  return { dir, peak: Math.max(distance, previous?.dir === dir ? previous.peak : 0) };
}
