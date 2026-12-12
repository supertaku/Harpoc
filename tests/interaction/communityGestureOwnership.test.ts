import { describe, expect, it } from '@jest/globals';
import {
  endGestureOwner,
  startGestureOwner,
  updateGestureOwner,
} from '../../src/engine/interaction/communityGestureOwnership';

describe('community gesture ownership', () => {
  it('assigns a single pointer to resident drag or blank-space pan', () => {
    expect(startGestureOwner(0, true)).toBe('idle');
    expect(startGestureOwner(1, true)).toBe('resident-drag');
    expect(startGestureOwner(1, false)).toBe('camera-pan');
  });

  it('assigns multiple pointers to pinch immediately', () => {
    expect(startGestureOwner(2, true)).toBe('pinch');
    expect(startGestureOwner(2, false)).toBe('pinch');
  });

  it('keeps pinch ownership when one pointer remains and resets after full release', () => {
    const pinchOwner = startGestureOwner(2, true);

    expect(updateGestureOwner(pinchOwner, 1)).toBe('pinch');
    expect(updateGestureOwner(pinchOwner, 0)).toBe('idle');
    expect(endGestureOwner()).toBe('idle');
  });

  it('keeps single-pointer ownership until that pointer lifts', () => {
    expect(updateGestureOwner('camera-pan', 1)).toBe('camera-pan');
    expect(updateGestureOwner('resident-drag', 1)).toBe('resident-drag');
    expect(updateGestureOwner('camera-pan', 0)).toBe('idle');
    expect(updateGestureOwner('resident-drag', 0)).toBe('idle');
  });

  it('promotes a single-pointer owner to sticky pinch when another pointer joins', () => {
    expect(updateGestureOwner('camera-pan', 2)).toBe('pinch');
    expect(updateGestureOwner('resident-drag', 2)).toBe('pinch');
    expect(updateGestureOwner('pinch', 1)).toBe('pinch');
  });
});
