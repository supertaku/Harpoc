import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Path } from '@shopify/react-native-skia';
import type { Direction, Vector2 } from '../../contracts/world';
import { Canvas } from '../../ui/Canvas';
import { useTicks } from './hooks';
import { isIndoor } from './indoor';
import { useDaylight } from './Lighting';
import { newLook } from './model';
import { useQuiet } from './QuietHours';
import { nearestCell, routeTo, type WalkingMap } from './routes';
import { Still } from './Sakuga';
import { Pip } from './Speech';
import { Sprite } from './Sprite';

// Something rare and lovely every few minutes. Only for looking at: nobody here holds anything.
export type Treat = 'parade' | 'balloons' | 'rainbow' | 'stars';
export const treatTimes = { first: 70_000, gap: 210_000 };

export function nextTreat(last: Treat | undefined, indoor: boolean, night: boolean, random = Math.random): Treat {
  const choices: Treat[] = indoor ? ['parade', 'balloons'] : ['parade', 'balloons', night ? 'stars' : 'rainbow'];
  const fresh = choices.filter((treat) => treat !== last);
  return fresh[Math.floor(random() * fresh.length)]!;
}

/** One walk right across a place, from its left side to its right. */
export function routeAcross(map: WalkingMap): Vector2[] {
  const from = nearestCell(map, { x: 0.04, y: 0.53 }), to = nearestCell(map, { x: 0.96, y: 0.53 });
  return [from, ...(routeTo(map, from, to) ?? [])];
}

export const Treats = memo(function Treats({ map, theme, width, height, size, paused }: {
  map: WalkingMap; theme: number; width: number; height: number; size: number; paused: boolean;
}) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const night = useDaylight() === 'evening';
  const last = useRef<Treat>(undefined);
  const [turn, take] = useState(0);
  const [treat, show] = useState<Treat>();
  const on = !still && !quiet && !paused;
  useEffect(() => {
    if (!on) return show(undefined);
    if (treat) return;
    const timer = setTimeout(() => {
      take((n) => n + 1);
      last.current = nextTreat(last.current, isIndoor(theme), night);
      show(last.current);
    }, turn ? treatTimes.gap : treatTimes.first);
    return () => clearTimeout(timer);
  }, [on, treat, turn, theme, night]);
  if (!on || !treat) return null;
  const done = () => show(undefined);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {treat === 'parade' || treat === 'balloons'
        ? <Procession key={turn} kind={treat} route={routeAcross(map)} width={width} height={height} size={size} done={done} />
        : <Sky key={turn} kind={treat} width={width} height={height} done={done} />}
    </View>
  );
});

const music = ['🎺', '🥁', '🎶', '🎉', '🎵'];
function Procession({ kind, route, width, height, size, done }: {
  kind: 'parade' | 'balloons'; route: Vector2[]; width: number; height: number; size: number; done: () => void;
}) {
  const [looks] = useState(() => Array.from({ length: kind === 'parade' ? 5 : 1 }, newLook));
  const [walked] = useState(() => new Animated.Value(0));
  const [began] = useState(Date.now);
  const frame = useTicks(110, true);
  // How far along the route each turn is, in points.
  const { stops, length } = useMemo(() => {
    let sum = 0;
    const list = route.map((p, i) => {
      const q = route[i - 1] ?? p;
      sum += Math.max(i ? 1 : 0, Math.hypot((p.x - q.x) * width, (p.y - q.y) * height));
      return sum;
    });
    return { stops: list, length: sum };
  }, [route, width, height]);
  const members = looks.length + (kind === 'parade' ? 1 : 0);
  const space = size * 0.72, all = length + members * space, speed = size * 1.05;
  useEffect(() => {
    if (route.length < 2) return done();
    const walk = Animated.timing(walked, { toValue: all, duration: (all / speed) * 1000, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    walk.start(({ finished }) => { if (finished) done(); });
    return () => walk.stop();
  }, [walked]);
  if (route.length < 2) return null;
  const at = ((Date.now() - began) / 1000) * speed;
  return Array.from({ length: members }, (_, i) => {
    const late = i * space, own = at - late;
    const leg = Math.max(1, stops.findIndex((stop) => stop > own));
    const a = route[leg - 1]!, b = route[leg]!;
    const face: Direction = a.x === b.x ? (b.y > a.y ? 'south' : 'north') : b.x > a.x ? 'east' : 'west';
    const range = stops.map((stop) => stop + late);
    const pip = kind === 'parade' && i === 0;
    return (
      <Animated.View key={i} style={{ position: 'absolute', left: -size / 2, top: -size,
        opacity: walked.interpolate({ inputRange: [late, late + size, late + length - size, late + length], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
        transform: [
          { translateX: walked.interpolate({ inputRange: range, outputRange: route.map((p) => p.x * width), extrapolate: 'clamp' }) },
          { translateY: walked.interpolate({ inputRange: range, outputRange: route.map((p) => p.y * height), extrapolate: 'clamp' }) },
        ] }}>
        {pip ? <Pip size={size} walking facingLeft={face === 'west'} />
          : <Sprite friend={{ sprite: looks[kind === 'parade' ? i - 1 : i]! }} size={size} direction={face} frame={frame + i} walking />}
        <Text style={{ position: 'absolute', width: size * 1.6, left: size * -0.3, top: size * (kind === 'balloons' ? -0.32 : -0.12) - (((frame + i) >> 2) % 2) * 2,
          textAlign: 'center', fontSize: size * (kind === 'balloons' ? 0.36 : 0.26) }}>
          {kind === 'balloons' ? '🎈🎈🎈' : music[i % music.length]}
        </Text>
      </Animated.View>
    );
  });
}

const colours = ['#FF8A7A', '#FFC46B', '#FFF08A', '#9BE59B', '#8CC8FF', '#C6A4FF'];
function Sky({ kind, width, height, done }: { kind: 'rainbow' | 'stars'; width: number; height: number; done: () => void }) {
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
