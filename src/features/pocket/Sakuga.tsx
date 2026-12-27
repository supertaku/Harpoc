import { createContext, useContext, useState, useRef, useEffect, type ReactNode } from 'react';
import { Animated, Pressable, View, type PressableProps } from 'react-native';
import { Drawn, type Reel } from '../../ui/sakuga/Drawn';
import { during, hues, kira, puff, ring, ticks } from '../../ui/sakuga/effects';
import type { Vector2 } from '../../contracts/world';
import { play, type Cue } from './audio';

export const Subtle = createContext(false);
export const Still = createContext(false);
type Kind = 'spark' | 'dust' | 'ring';
const Emit = createContext<(point: Vector2, kind: Kind) => void>(() => {});
export const useEffectAt = () => useContext(Emit);

const paper = 120, mid = paper / 2;
const reels: Record<Kind, Reel> = {
  // Under a finger.
  spark: { width: paper, height: paper, frames: 12, fps: 30, draw: (g, frame) => {
    const t = frame / 30, wave = during(t, 0, 0.3), kick = during(t, 0.02, 0.34);
    if (wave !== undefined) ring(g, mid, mid, wave, { rx: 24, thick: 3.4 });
    if (kick !== undefined) ticks(g, mid, mid, kick, { n: 6, fan: Math.PI / 3, angle: -0.5, r: 23, long: 9, color: hues.gold });
    [[33, -28], [-35, 21]].forEach(([x, y], i) => {
      const gleam = during(t, 0.05 + i * 0.06, 0.28);
      if (gleam !== undefined) kira(g, mid + x!, mid + y!, gleam, { r: 10 - i * 2 });
    });
  } },
  // Under feet that land.
  dust: { width: paper, height: paper, frames: 17, fps: 30, draw: (g, frame) => {
    const t = frame / 30, kick = during(t, 0, 0.3);
    [-1, 1].forEach((side, i) => {
      const cloud = during(t, i * 0.03, 0.5);
      if (cloud !== undefined) puff(g, mid + side * 9, mid + 3, cloud, { size: 8, seed: i * 6 + 4, dx: side * 17, dy: -7 });
    });
    if (kick !== undefined) ticks(g, mid, mid + 4, kick, { n: 4, fan: 0.7, angle: -Math.PI / 2, r: 22, long: 9, color: hues.fill });
  } },
  ring: { width: paper, height: paper, frames: 15, fps: 30, draw: (g, frame) => ring(g, mid, mid, frame / 15, { rx: 38 }) },
};
/** Plays once, with its middle on the spot it is put. */
export const Flourish = ({ kind }: { kind: Kind }) => <Drawn reel={reels[kind]} style={{ position: 'absolute', left: -mid, top: -mid }} />;

export function SakugaLayer({ children }: { children: ReactNode }) {
  const still = useContext(Still);
  const subtle = useContext(Subtle);
  const serial = useRef(0);
  const [effect, set] = useState<{ p: Vector2; kind: Kind; key: number }>();
  const [emit] = useState(() => (p: Vector2, kind: Kind) => set({ p, kind, key: ++serial.current }));
  useEffect(() => {
    if (!effect) return;
    const timeout = setTimeout(() => set(undefined), 510);
    return () => clearTimeout(timeout);
  }, [effect]);
  return (
    <Emit.Provider value={emit}>
      {children}
      {!still && !subtle && effect && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: effect.p.x,
            top: effect.p.y,
            width: 1,
            height: 1,
            overflow: 'visible',
            zIndex: 1000,
          }}
        >
          <Flourish key={effect.key} kind={effect.kind} />
        </View>
      )}
    </Emit.Provider>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function GamePress({ onPress, style, onPressIn, onPressOut, cue = 'tap', spark = true, ...props }: PressableProps & {
  cue?: Cue;
  /** Off for what has an effect of its own. */
  spark?: boolean;
}) {
  const still = useContext(Still);
  const emit = useEffectAt();
  const [scale] = useState(() => new Animated.Value(1));
  const [pressed, press] = useState(false);
  return (
    <AnimatedPressable
      {...props}
      style={[
        typeof style === 'function' ? style({ pressed }) : style,
        !still && {
          transform: [
            { scaleX: scale },
            { scaleY: scale.interpolate({ inputRange: [0.9, 1], outputRange: [0.84, 1] }) },
          ],
        },
      ]}
      onPressIn={(event) => {
        press(true);
        if (!still) {
          scale.stopAnimation();
          scale.setValue(0.91);
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        press(false);
        if (!still)
          Animated.spring(scale, {
            toValue: 1,
            stiffness: 420,
            damping: 15,
            mass: 0.75,
            useNativeDriver: true,
            isInteraction: false,
          }).start();
        onPressOut?.(event);
      }}
      onPress={(event) => {
        const { pageX: x, pageY: y } = event.nativeEvent;
        if (spark && !still && Number.isFinite(x + y)) emit({ x, y }, 'spark');
        play(cue);
        onPress?.(event);
      }}
    />
  );
}
