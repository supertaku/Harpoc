export type CommunityGestureOwner = 'idle' | 'camera-pan' | 'resident-drag' | 'pinch';

/** Assign the first pointer sequence to a resident drag or a blank-space pan. */
export function startGestureOwner(pointerCount: number, residentHit: boolean): CommunityGestureOwner {
  'worklet';
  if (pointerCount <= 0) return 'idle';
  if (pointerCount > 1) return 'pinch';
  return residentHit ? 'resident-drag' : 'camera-pan';
}

/** Pinch retains exclusive ownership until every pointer in its sequence lifts. */
export function updateGestureOwner(
  owner: CommunityGestureOwner,
  pointerCount: number,
): CommunityGestureOwner {
  'worklet';
  if (pointerCount <= 0) return 'idle';
  if (owner === 'pinch' || pointerCount > 1) return 'pinch';
  return owner;
}

export function endGestureOwner(): CommunityGestureOwner {
  'worklet';
  return 'idle';
}
