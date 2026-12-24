import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { gestureOf, type Gesture } from './gestures';

/** Plays a list of moments one after another. A new `turn` starts it from the top. */
export function useBeats<T extends { ms: number }>(beats: readonly T[] | undefined, turn: number | undefined) {
  const [at, step] = useState({ turn, index: 0 });
  useEffect(() => {
    if (!beats) return;
    let index = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      step({ turn, index });
      const beat = beats[index++];
      if (beat) timer = setTimeout(next, beat.ms);
    };
    next();
    return () => clearTimeout(timer);
  }, [beats, turn]);
  return beats?.[at.turn === turn ? at.index : 0];
}

/** Turns a gesture into a transform. `size` is the character's height. */
export function useGesture(name: Gesture | undefined, turn: unknown, size: number, on: boolean) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    t.setValue(0);
    if (!name || !on) return;
    const { ms, loop } = gestureOf(name);
    const once = Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    const play = loop ? Animated.loop(once) : once;
    play.start();
    return () => play.stop();
  }, [name, turn, on, t]);
  return useMemo(() => {
    if (!name || !on) return [];
    const { at, x, y, turn: turns, wide, tall } = gestureOf(name);
    const follow = (list: number[], scale = 1) => t.interpolate({ inputRange: at, outputRange: list.map((n) => n * scale) });
    return [
      ...(x ? [{ translateX: follow(x, size) }] : []),
      ...(y ? [{ translateY: follow(y, size) }] : []),
      ...(turns ? [{ rotate: t.interpolate({ inputRange: at, outputRange: turns.map((n) => n + 'deg') }) }] : []),
      ...(wide ? [{ scaleX: follow(wide) }] : []),
      ...(tall ? [{ scaleY: follow(tall) }] : []),
    ];
  }, [name, on, size, t]);
}
