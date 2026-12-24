import type { Vector2 } from './world';

/** The scene's edges, in scene pixels. */
export interface WorldBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** screen = scenePixel * zoom + translation. Translation is in screen layout pixels. */
export interface CameraState {
  readonly translation: Vector2;
  readonly zoom: number;
}

/** Width and height in screen layout pixels. */
export interface CameraViewport {
  readonly width: number;
  readonly height: number;
}
