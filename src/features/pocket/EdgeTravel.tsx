import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import type { Direction, Vector2 } from '../../contracts/world';
import { swipeTo } from './camera';
import { Still, ui, cream, ink } from './kit';

export const arrow: Record<Direction, string> = { north: '↑', south: '↓', east: '→', west: '←' };
const vector = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] } as const;

/** The place follows a finger a little. Past a point, or with a quick flick, letting go leads to the next one. */
export function useTravel(width: number, height: number, paused: boolean, enter: React.RefObject<Direction | undefined>, onGo: (d: Direction) => void, available: (d: Direction) => boolean) {
  const still = useContext(Still);
  const [arrival] = useState(enter.current);
  const [phase] = useState(() => new Animated.Value(arrival && !still ? 1 : 0));
  const [pull] = useState(() => new Animated.ValueXY());
  const [side, face] = useState<Direction>(arrival ?? 'north');
  const [pending, preview] = useState<Direction>();
  const since = useRef(0);
  const last = useRef<Vector2>({ x: 0, y: 0 });
  const leaving = useRef(false);
  useEffect(() => {
    enter.current = undefined;
    if (!arrival || still) return;
    const show = Animated.timing(phase, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    show.start();
    return () => show.stop();
  }, [arrival, phase, still, enter]);
  const settle = () => {
    last.current = { x: 0, y: 0 };
    preview(undefined);
    if (still) pull.setValue({ x: 0, y: 0 });
    else Animated.spring(pull, { toValue: { x: 0, y: 0 }, damping: 18, stiffness: 260, mass: 0.7, useNativeDriver: true }).start();
  };
  useEffect(() => { if (paused) settle(); }, [paused]);
  const go = (dir: Direction) => {
    if (leaving.current) return;
    leaving.current = true;
    enter.current = dir;
    if (still) return onGo(dir);
    face(dir);
    Animated.timing(phase, { toValue: -1, duration: 150, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => onGo(dir));
  };
  const [x, y] = vector[side];
  return {
    pending,
    go,
    begin: () => { since.current = Date.now(); },
    track: (delta: Vector2) => {
      if (paused || leaving.current) return;
      last.current = delta;
      const across = Math.abs(delta.x) > Math.abs(delta.y);
      const dir = swipeTo(delta, Infinity), open = !!dir && available(dir);
      if (!still) pull.setValue(across ? { x: delta.x * (available(delta.x > 0 ? 'west' : 'east') ? 0.4 : 0.1), y: 0 } : { x: 0, y: delta.y * (available(delta.y > 0 ? 'north' : 'south') ? 0.4 : 0.1) });
      preview(open ? dir : undefined);
    },
    release: () => {
      const dir = paused ? undefined : swipeTo(last.current, Date.now() - since.current);
      if (dir && available(dir)) go(dir);
      else settle();
    },
    reset: settle,
    style: still ? undefined : {
      opacity: phase.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
      transform: [
        ...pull.getTranslateTransform(),
        { translateX: Animated.multiply(phase, width * x * 0.32) }, { translateY: Animated.multiply(phase, height * y * 0.24) },
      ],
    },
  };
}

/** Where letting go leads. */
export function EdgePreview({ dir, name }: { dir: Direction; name: string }) {
  const align = dir === 'north' ? { top: '15%' as const } : dir === 'south' ? { bottom: '24%' as const } : dir === 'west' ? { left: 14, top: '42%' as const } : { right: 14, top: '42%' as const };
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" accessibilityLabel={`Let go to visit ${name}`} style={[styles.preview, align]}>
      <Text style={[ui.name, { fontSize: 22 }]}>{arrow[dir]}</Text>
      <Text numberOfLines={1} style={[ui.name, { flexShrink: 1 }]}>{name}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  preview: {
    position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '64%', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 19, borderColor: ink, borderWidth: 2, borderBottomWidth: 4, backgroundColor: cream,
  },
});
