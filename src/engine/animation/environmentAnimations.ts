import type { AssetRectangle } from '../../assets/types';
import type { CameraState, CameraViewport } from '../../contracts/world-map';

export interface EnvironmentAnimationDefinition {
  readonly assetId: string;
  readonly frames: readonly AssetRectangle[];
  readonly frameDurationMs: number;
}

export const ENVIRONMENT_ANIMATION_OBJECT_CLASS = 'environment-animation';

export const ENVIRONMENT_ANIMATIONS: Readonly<Record<string, EnvironmentAnimationDefinition>> = {
  'environment.pigeon': {
    assetId: 'environment.pigeon.sheet',
    frames: [0, 0, 0, 1, 2, 3, 4, 5, 0, 0, 1, 2, 3, 4, 5].map(i => ({ x: i * 16, y: 0, width: 16, height: 16 })),
    frameDurationMs: 175,
  },
  'environment.fountain': {
    assetId: 'environment.fountain.sheet',
    frames: Array.from({ length: 8 }, (_, i) => ({ x: i * 32, y: 0, width: 32, height: 48 })),
    frameDurationMs: 130,
  },
  'environment.wall-candle': {
    assetId: 'environment.candle.wall.sheet',
    frames: [
      { x: 0, y: 0, width: 16, height: 32 },
      { x: 16, y: 0, width: 16, height: 32 },
      { x: 32, y: 0, width: 16, height: 32 },
    ],
    frameDurationMs: 100,
  },
};

export function environmentAnimationFrameIndex(
  elapsedMs: number,
  frameDurationMs: number,
  frameCount: number,
  reduceMotion = false,
): number {
  if (reduceMotion || frameCount <= 1 || frameDurationMs <= 0) return 0;
  return Math.floor(Math.max(0, elapsedMs) / frameDurationMs) % frameCount;
}

export function shouldRunEnvironmentAnimation(active: boolean, onScreen: boolean, reduceMotion: boolean): boolean {
  return active && onScreen && !reduceMotion;
}

export function environmentRectangleIntersectsViewport(
  camera: CameraState,
  viewport: CameraViewport,
  rectangle: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
): boolean {
  'worklet';
  if (camera.zoom <= 0 || viewport.width <= 0 || viewport.height <= 0) return false;
  const left = rectangle.x * camera.zoom + camera.translation.x;
  const top = rectangle.y * camera.zoom + camera.translation.y;
  const right = left + rectangle.width * camera.zoom;
  const bottom = top + rectangle.height * camera.zoom;
  return right > 0 && left < viewport.width && bottom > 0 && top < viewport.height;
}
