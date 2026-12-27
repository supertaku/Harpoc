import { useContext, useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { Drawn, type Reel } from '../../ui/sakuga/Drawn';
import { burst, during, hues, kira, ring } from '../../ui/sakuga/effects';
import { Still } from './kit';

// Somebody was called, and here they are.
const arrival: Reel = { width: 200, height: 200, frames: 17, fps: 30, draw: (g, frame) => {
  const t = frame / 30, flash = during(t, 0, 0.44), wave = during(t, 0.05, 0.5);
  if (wave !== undefined) ring(g, 100, 100, wave, { rx: 74, thick: 6, color: hues.gold });
  if (flash !== undefined) burst(g, 100, 100, flash, { r: 62, seed: 2 });
  [[-66, -40], [64, -56], [58, 44]].forEach(([x, y], i) => {
    const gleam = during(t, 0.12 + i * 0.06, 0.32);
    if (gleam !== undefined) kira(g, 100 + x!, 100 + y!, gleam, { r: 14 - i * 2 });
  });
} };
export const Burst = () => <Drawn reel={arrival} style={{ position: 'absolute', top: -100, left: -100 }} />;

export function useFloat(active: boolean, duration = 1400) {
  const [y] = useState(() => new Animated.Value(0));
  const still = useContext(Still);
  useEffect(() => {
    if (!active || still) return;
    const move = (toValue: number) =>
      Animated.timing(y, { toValue, duration, useNativeDriver: true, isInteraction: false });
    const loop = Animated.loop(Animated.sequence([move(-5), move(0)]));
    loop.start();
    return () => {
      loop.stop();
      y.setValue(0);
    };
  }, [active, still, duration, y]);
  return y;
}
