import type { CameraState } from '../../contracts/camera';
import type { Vector2 } from '../../contracts/world';

/** The lab, the screen it is seen on, and how far the bars reach into that screen. */
export type LabView = { world: { width: number; height: number }; width: number; height: number; top: number; bottom: number };
export const nearest = 2;
/** The whole lab at once, between the bars. */
export const furthest = ({ world, width, height, top, bottom }: LabView) => Math.min(1, width / world.width, (height - top - bottom) / world.height);

const along = (size: number, from: number, to: number, value: number) =>
  (size <= to - from ? from + (to - from - size) / 2 : Math.max(to - size, Math.min(from, value)));
/** The lab is bigger than the screen, so it can be moved around. Never past its edges, and the bars never hide a door for good. */
export function boundLab(view: LabView, zoom: number, { x, y }: Vector2): CameraState {
  const z = Math.max(furthest(view), Math.min(nearest, zoom));
  return { zoom: z, translation: { x: along(view.world.width * z, 0, view.width, x), y: along(view.world.height * z, view.top, view.height - view.bottom, y) } };
}
/** The camera that has this point of the lab, in fractions, in the middle. */
export const lookAt = (view: LabView, p: Vector2, zoom: number) =>
  boundLab(view, zoom, { x: view.width / 2 - p.x * view.world.width * zoom, y: (view.top + view.height - view.bottom) / 2 - p.y * view.world.height * zoom });
export const onScreen = (view: LabView, { zoom, translation }: CameraState, p: Vector2): Vector2 =>
  ({ x: translation.x + p.x * view.world.width * zoom, y: translation.y + p.y * view.world.height * zoom });
export const inWorld = (view: LabView, { zoom, translation }: CameraState, p: Vector2): Vector2 =>
  ({ x: (p.x - translation.x) / zoom / view.world.width, y: (p.y - translation.y) / zoom / view.world.height });
