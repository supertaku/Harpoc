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

const rest: Omit<ReturnType<typeof gestureOf>, 'ms' | 'loop'> = { at: [0, 1] };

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
  // Every part stays in the list, even at rest. Android keeps the last tilt it drew when a part goes missing,
  // so someone cut short in the middle of a roll would walk on lying down.
  return useMemo(() => {
    const { at, x, y, turn: turns, wide, tall } = name && on ? gestureOf(name) : rest;
    const follow = (list: number[] | undefined, still: number, scale = 1) =>
      t.interpolate({ inputRange: at, outputRange: at.map((_, i) => (list?.[i] ?? still) * scale) });
    return [
      { translateX: follow(x, 0, size) }, { translateY: follow(y, 0, size) },
      { rotate: t.interpolate({ inputRange: at, outputRange: at.map((_, i) => `${turns?.[i] ?? 0}deg`) }) },
      { scaleX: follow(wide, 1) }, { scaleY: follow(tall, 1) },
    ];
  }, [name, on, size, t]);
}
