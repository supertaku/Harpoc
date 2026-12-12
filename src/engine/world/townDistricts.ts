import type { CameraState, CameraViewport } from '../../contracts/world-map';

/** Bias the label toward the visible edge when the camera can't center a landmark. */
export function visibleDistrict(camera: CameraState, viewport: CameraViewport): number {
  'worklet';
  const { zoom, translation } = camera;
  const x = (viewport.width / 2 - translation.x) / zoom;
  const top = -translation.y / zoom;
  const halfHeight = viewport.height / (2 * zoom);
  const y = top + Math.min(halfHeight, 24 * 16 + top / 2);
  const column = x < 37 * 16 ? 0 : x < 83 * 16 ? 1 : 2;
  const row = y < 35 * 16 ? 0 : y < 79 * 16 ? 1 : y < 107 * 16 ? 2 : 3;
  return row * 3 + column;
}
