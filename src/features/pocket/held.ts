import { useRef } from 'react';

// Keeps the last value while something covers the town. A picture that hasn't changed
// isn't drawn again, so opening a panel never makes the town flicker.
export function useHeld<T>(value: T, hold: boolean): T {
  const last = useRef(value);
  if (!hold) last.current = value;
  return last.current;
}
