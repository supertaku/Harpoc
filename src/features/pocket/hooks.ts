import { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

/** Counts up every `ms` while `on`. Pictures use it to pick their next frame. */
export function useTicks(ms: number, on: boolean) {
  const [tick, next] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => next((n) => n + 1), ms);
    return () => clearInterval(timer);
  }, [ms, on]);
  return tick;
}

/** Handles Android's back button while `on`. Whatever opened last hears it first. */
export function useBack(back: () => void, on = true) {
  const latest = useRef(back);
  useEffect(() => { latest.current = back; });
  useEffect(() => {
    if (!on) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => subscription.remove();
  }, [on]);
}
