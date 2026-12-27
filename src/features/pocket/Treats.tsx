import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { Path } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { useDaylight } from './Lighting';
import { isIndoor } from './maps';

// Something rare and lovely every few minutes. Only for looking at: nobody here holds anything.
export type Treat = 'parade' | 'balloons' | 'rainbow' | 'stars';
export const treatTimes = { first: 70_000, gap: 210_000 };

export function nextTreat(last: Treat | undefined, indoor: boolean, night: boolean, random = Math.random): Treat {
  const choices: Treat[] = indoor ? ['parade', 'balloons'] : ['parade', 'balloons', night ? 'stars' : 'rainbow'];
  const fresh = choices.filter((treat) => treat !== last);
  return fresh[Math.floor(random() * fresh.length)]!;
}

/** What is on right now, if anything. Whoever shows it says when it is over. */
export function useTreat(theme: number, on: boolean) {
  const night = useDaylight() === 'evening';
  const last = useRef<Treat>(undefined);
  const [turn, take] = useState(0);
  const [kind, show] = useState<Treat>();
  useEffect(() => {
    if (!on) return show(undefined);
    if (kind) return;
    const timer = setTimeout(() => {
      take((n) => n + 1);
      last.current = nextTreat(last.current, isIndoor(theme), night);
      show(last.current);
    }, turn ? treatTimes.gap : treatTimes.first);
    return () => clearTimeout(timer);
  }, [on, kind, turn, theme, night]);
  const done = useCallback(() => show(undefined), []);
  return { kind, done };
}

const colours = ['#FF8A7A', '#FFC46B', '#FFF08A', '#9BE59B', '#8CC8FF', '#C6A4FF'];
export function Sky({ kind, width, height, done }: { kind: 'rainbow' | 'stars'; width: number; height: number; done: () => void }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const show = Animated.timing(t, { toValue: 1, duration: kind === 'rainbow' ? 16_000 : 2_600, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    show.start(({ finished }) => { if (finished) done(); });
    return () => show.stop();
  }, [t]);
  const w = width / 2, h = w * 0.55;
  const arcs = useMemo(() => colours.map((_, i) => {
    const inset = i * w * 0.022 + 6;
    return `M${inset} ${h}A${w / 2 - inset} ${h - inset} 0 0 1 ${w - inset} ${h}`;
  }), [w, h]);
  if (kind === 'rainbow')
    return (
      <Animated.View style={{ position: 'absolute', left: width / 4, top: height * 0.34, width: w, height: h,
        opacity: t.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.5, 0.5, 0] }) }}>
        <Canvas style={StyleSheet.absoluteFill}>
          {arcs.map((path, i) => <Path key={i} path={path} style="stroke" strokeWidth={w * 0.023} color={colours[i]!} />)}
        </Canvas>
      </Animated.View>
    );
  return [0, 1, 2].map((i) => (
    <Animated.View key={i} style={{ position: 'absolute', left: width * (0.42 + i * 0.09), top: height * (0.36 + i * 0.05), width: 74, height: 3, borderRadius: 2,
      backgroundColor: '#FFF6C9', opacity: t.interpolate({ inputRange: [i * 0.22, i * 0.22 + 0.08, i * 0.22 + 0.34, 1], outputRange: [0, 1, 0, 0], extrapolate: 'clamp' }),
      transform: [
        { translateX: t.interpolate({ inputRange: [i * 0.22, i * 0.22 + 0.34], outputRange: [0, -150], extrapolate: 'clamp' }) },
        { translateY: t.interpolate({ inputRange: [i * 0.22, i * 0.22 + 0.34], outputRange: [0, 84], extrapolate: 'clamp' }) },
        { rotate: '-29deg' },
      ] }} />
  ));
}
