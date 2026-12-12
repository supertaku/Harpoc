import type { AnimationDefinition, AnimationDirection } from '../../assets/types';

export type ResidentAnimationState = 'idle' | 'walk';

export interface AnimationFrameSelection {
  readonly animationId: string;
  readonly frameIndex: number;
  /** The body/default frame selected from `AnimationDefinition.frames`. */
  readonly assetId: string;
  /** Optional synchronized frames for composited layers other than the body. */
  readonly layerAssetIds: Readonly<Record<string, string>>;
  readonly completed: boolean;
}

/**
 * Selects a deterministic frame using elapsed simulation time in milliseconds.
 * Animation IDs use `animation.<state>.<direction>`. Missing movement/direction
 * definitions fall back to the requested directional idle, then the first idle.
 */
export function selectAnimationFrame(
  animations: readonly AnimationDefinition[] | undefined,
  state: ResidentAnimationState,
  direction: AnimationDirection,
  elapsedMs: number,
): AnimationFrameSelection | undefined {
  if (!animations?.length) return undefined;

  const requested = animations.find((animation) => isAnimation(animation, state, direction));
  const fallback = state === 'idle'
    ? undefined
    : animations.find((animation) => isAnimation(animation, 'idle', direction));
  const anyIdle = animations.find((animation) => animationKind(animation) === 'idle');
  const animation = requested ?? fallback ?? anyIdle;
  if (!animation || animation.frames.length === 0) return undefined;

  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const duration = Number.isFinite(animation.duration) && animation.duration > 0
    ? animation.duration
    : 1;
  const elapsedFrames = elapsed / duration;
  const frameCount = animation.frames.length;
  const frameIndex = Number.isFinite(elapsedFrames)
    ? animation.loop
      ? Math.floor(elapsedFrames) % frameCount
      : Math.min(Math.floor(elapsedFrames), frameCount - 1)
    : animation.loop
      ? 0
      : frameCount - 1;
  const assetId = animation.frames[frameIndex];
  if (typeof assetId !== 'string' || assetId.length === 0) return undefined;
  const completed = !animation.loop && (!Number.isFinite(elapsedFrames) || elapsedFrames >= frameCount);

  const layerAssetIds: Record<string, string> = {};
  for (const [layer, frames] of Object.entries(animation.layerFrames ?? {})) {
    const assetId = frames[frameIndex];
    if (assetId) layerAssetIds[layer] = assetId;
  }

  return {
    animationId: animation.id,
    frameIndex,
    assetId,
    layerAssetIds,
    completed,
  };
}

function isAnimation(
  animation: AnimationDefinition,
  state: ResidentAnimationState,
  direction: AnimationDirection,
): boolean {
  return animation.direction === direction && animationKind(animation) === state;
}

function animationKind(animation: AnimationDefinition): ResidentAnimationState | undefined {
  const [, kind] = animation.id.split('.');
  return kind === 'idle' || kind === 'walk' ? kind : undefined;
}
