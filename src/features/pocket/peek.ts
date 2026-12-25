import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Whose password is showing, one at a time. Leaving Harpoc hides it again. */
export function usePeek<T>() {
  const [open, show] = useState<T>();
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state !== 'active') show(undefined); });
    return () => subscription.remove();
  }, []);
  return [open, show] as const;
}
