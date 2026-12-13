import type { CameraState, CameraViewport } from '../../contracts/world-map';
import type { Vector2 } from '../../contracts/world';

/** Districts share one navigation grid. The town proper starts 20 tiles inland. */
export function outerDistrict({ x, y }: Vector2): number | undefined {
  'worklet';
  if (y < 20 * 16) return 12;
  if (y >= 185 * 16) return 15;
  if (x < 20 * 16) return 13;
  if (x >= 140 * 16) return 14;
}

/** Bias the label toward the visible edge when the camera can't center a landmark. */
export function visibleDistrict(camera: CameraState, viewport: CameraViewport): number {
  'worklet';
  const { zoom, translation } = camera;
  const x = (viewport.width / 2 - translation.x) / zoom;
  const y = (viewport.height / 2 - translation.y) / zoom;
  if (translation.y >= -1) return 12;
  if (translation.y + 213 * 16 * zoom <= viewport.height + 1) return 15;
  const outer = outerDistrict({ x, y });
  if (outer !== undefined) return outer;
  const column = x < 57 * 16 ? 0 : x < 103 * 16 ? 1 : 2;
  const row = y < 55 * 16 ? 0 : y < 99 * 16 ? 1 : y < 127 * 16 ? 2 : 3;
  return row * 3 + column;
}
