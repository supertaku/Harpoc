import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Circle, Path } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import type { Direction, Vector2 } from '../../contracts/world';
import { Still, ui, cream, ink } from './kit';
import { edgeIntent, holdMs } from './camera';

const arrow = { north: '↑', south: '↓', east: '→', west: '←' };
const vector = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] } as const;

type Request = { dir: Direction; since: number; peak: number };
export function useTravel(
  width: number,
  height: number,
  paused: boolean,
  enter: React.RefObject<Direction | undefined>,
  onGo: (d: Direction) => void,
  available: (d: Direction) => boolean,
) {
  const still = useContext(Still);
  const [arrival] = useState(enter.current);
  const [phase] = useState(() => new Animated.Value(arrival && !still ? 1 : 0));
  const [pending, preview] = useState<Request>();
  const active = useRef<Request | undefined>(undefined);
  const committed = useRef(false);
  const withdrawn = useRef<Direction | undefined>(undefined);
  const go = useRef(onGo);
  go.current = onGo;
  const [heading, setHeading] = useState<Direction>(arrival ?? 'north');
  function cancel() {
    if (!active.current || committed.current) return;
    active.current = undefined;
    preview(undefined);
  }
  function track(delta: Vector2) {
    if (committed.current || paused) return;
    const intent = edgeIntent(delta, active.current);
    if (!intent || !available(intent.dir)) {
      withdrawn.current =
        Math.max(Math.abs(delta.x), Math.abs(delta.y)) >= 32
          ? (active.current?.dir ?? withdrawn.current)
          : undefined;
      cancel();
      return;
    }
    if (withdrawn.current === intent.dir) return;
    withdrawn.current = undefined;
    if (active.current?.dir === intent.dir) {
      active.current.peak = intent.peak;
      return;
    }
    const request = { ...intent, since: Date.now() };
    active.current = request;
    setHeading(intent.dir);
    preview({ ...request });
  }
  useEffect(() => {
    enter.current = undefined;
    if (!arrival || still) return;
    const show = Animated.timing(phase, {
      toValue: 0,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    show.start();
    return () => show.stop();
  }, [arrival, phase, still, enter]);
  useEffect(() => {
    if (paused) {
      cancel();
      phase.setValue(0);
      return;
    }
    if (!pending) return;
    const { dir } = pending;
    const depart = Animated.timing(phase, {
      toValue: -1,
      duration: still ? 0 : 170,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    });
    const timer = setTimeout(
      () => {
        if (active.current?.since !== pending.since || active.current.dir !== dir) return;
        committed.current = true;
        depart.start(({ finished }) => {
          if (!finished || active.current?.since !== pending.since) return;
          enter.current = dir;
          go.current(dir);
        });
      },
      Math.max(0, holdMs - (Date.now() - pending.since)),
    );
    return () => {
      clearTimeout(timer);
      if (committed.current) {
        depart.stop();
        phase.setValue(0);
      }
      committed.current = false;
    };
  }, [pending, paused, phase, still, enter]);
  const [x, y] = vector[heading];
  const style = still
    ? undefined
    : {
        opacity: phase.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
        transform: [
          { translateX: Animated.multiply(phase, width * x * 0.32) },
          { translateY: Animated.multiply(phase, height * y * 0.24) },
        ],
      };
  return {
    pending,
    track,
    style,
    reset: () => {
      withdrawn.current = undefined;
      cancel();
    },
  };
}

export function EdgePreview({ request, name }: { request: Request; name: string }) {
  const { dir, since } = request;
  const [progress, update] = useState(0);
  const still = useContext(Still);
  useEffect(() => {
    const id = setInterval(() => update(Math.min(1, (Date.now() - since) / holdMs)), still ? 160 : 32);
    return () => clearInterval(id);
  }, [since, still]);
  const path = 'M23 4 A19 19 0 1 1 23 42 A19 19 0 1 1 23 4';
  const align =
    dir === 'north'
      ? { top: '15%' as const }
      : dir === 'south'
        ? { bottom: '19%' as const }
        : dir === 'west'
          ? { left: 14, top: '38%' as const }
          : { right: 14, top: '38%' as const };
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityLabel={'Keep holding to visit ' + name + '. Release to cancel.'}
      style={[styles.preview, align]}
    >
      <View style={styles.dial}>
        <Canvas style={StyleSheet.absoluteFill}>
          <Circle cx={23} cy={23} r={19} color="#EBDAC1" style="stroke" strokeWidth={4} />
          <Path path={path} end={progress} color="#14806A" style="stroke" strokeWidth={5} strokeCap="round" />
        </Canvas>
        <Text
          style={[
            ui.name,
            { fontSize: 25, transform: [{ scale: still ? 1 : 1 + 0.13 * Math.sin(progress * Math.PI * 3) }] },
          ]}
        >
          {arrow[dir]}
        </Text>
      </View>
      <Text numberOfLines={1} style={[ui.name, { fontSize: 15 }]}>
        {name}
      </Text>
      <Text style={[ui.sub, { fontSize: 12 }]}>Release to cancel</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  preview: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    maxWidth: '56%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 19,
    borderColor: ink,
    borderWidth: 2,
    borderBottomWidth: 4,
    backgroundColor: cream,
  },
  dial: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
});
