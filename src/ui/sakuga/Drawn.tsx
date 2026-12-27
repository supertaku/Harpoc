import { useEffect, useRef } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { Picture } from '@shopify/react-native-skia';
import { Canvas } from '../Canvas';
import { sketch, type Pen } from './pen';

/** A short drawn animation: how many drawings, how many a second, and what is on each one. */
export type Reel = { width: number; height: number; frames: number; fps: number; draw: (pen: Pen, frame: number) => void };

/** Plays a reel once and stays on its last drawing. A different reel starts from its first. */
export function Drawn({ reel, still, done, style }: {
  reel: Reel;
  /** Shows only the last drawing. */
  still?: boolean;
  done?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { width, height } = reel;
  const at = (frame: number) => sketch(width, height, (pen) => reel.draw(pen, frame));
  const picture = useSharedValue(at(still ? reel.frames - 1 : 0));
  const latest = useRef(done);
  useEffect(() => { latest.current = done; });
  useEffect(() => {
    if (still) {
      picture.value = at(reel.frames - 1);
      return;
    }
    const start = Date.now();
    let shown = -1, next = 0;
    const turn = () => {
      const frame = Math.min(reel.frames - 1, Math.floor(((Date.now() - start) / 1000) * reel.fps));
      if (frame !== shown) picture.value = at((shown = frame));
      if (frame < reel.frames - 1) next = requestAnimationFrame(turn);
      else latest.current?.();
    };
    turn();
    return () => cancelAnimationFrame(next);
    // A reel is a new one every time it should play again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reel, still]);
  return <Canvas pointerEvents="none" accessible={false} style={StyleSheet.flatten([{ width, height }, style])}><Picture picture={picture} /></Canvas>;
}
