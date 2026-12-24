import { createContext, useContext, useState, useRef, useEffect, type ReactNode } from 'react';
import { Animated, Easing, Pressable, View, StyleSheet, type PressableProps } from 'react-native';
import { Circle, Path } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import type { Vector2 } from '../../contracts/world';
import { play, type Cue } from './audio';

// Native renditions of puff, ring, starNova and back from Sakuga VFX core.js.
// Justin Finkelman, MIT. See assets/pocket/Sakuga-LICENSE.
export const Subtle = createContext(false);
export const Still = createContext(false);
type Kind = 'spark' | 'dust' | 'ring';
const Emit = createContext<(point: Vector2, kind: Kind) => void>(() => {});
export const useEffectAt = () => useContext(Emit);
const back = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

export function Flourish({ kind }: { kind: Kind }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(t, {
      toValue: 1,
      duration: kind === 'spark' ? 470 : 490,
      easing: Easing.linear,
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [t, kind]);
  const dust = kind === 'dust',
    ring = kind === 'ring';
  const scale = t.interpolate(
    ring
      ? { inputRange: [0, 1], outputRange: [0.28, 1.28], easing: Easing.out(Easing.cubic) }
      : { inputRange: [0, dust ? 0.38 : 0.18, 0.56, 1], outputRange: [0, 1, 1, 0], easing: back },
  );
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -50,
        top: -50,
        width: 100,
        height: 100,
        opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1, 0] }),
        transform: [
          { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, dust ? -15 : 0] }) },
          { scale },
        ],
      }}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        {ring ? (
          <>
            <Circle cx={50} cy={50} r={34} color="#558175" style="stroke" strokeWidth={4} />
            <Circle cx={50} cy={50} r={34} color="#FFF8BC" style="stroke" strokeWidth={2.5} />
          </>
        ) : dust ? (
          [0, 1, 2, 3, 4].map((i) => (
            <Circle
              key={i}
              cx={50 + Math.cos(i * 1.26) * 6}
              cy={50 + Math.sin(i * 1.26) * 4}
              r={4 + i * 0.6}
              color="#FFF6DBCC"
            />
          ))
        ) : (
          <>
            <Circle cx={50} cy={50} r={35} color="#FFFBBD" style="stroke" strokeWidth={2} />
            <Path
              path="M76 4L79 16L90 19L79 22L76 36L73 22L61 19L73 16Z M22 58L25 69L36 72L25 75L22 87L19 75L8 72L19 69Z"
              color="#B56E25"
              style="stroke"
              strokeWidth={3}
              strokeJoin="round"
            />
            <Path
              path="M76 4L79 16L90 19L79 22L76 36L73 22L61 19L73 16Z M22 58L25 69L36 72L25 75L22 87L19 75L8 72L19 69Z"
              color="#FFED80"
            />
            <Path
              path="M22 18L32 31 M70 68L81 80 M82 49L93 50"
              color="#FFF9CC"
              style="stroke"
              strokeWidth={4}
              strokeCap="round"
            />
          </>
        )}
      </Canvas>
    </Animated.View>
  );
}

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
export function GamePress({ onPress, style, onPressIn, onPressOut, cue = 'tap', ...props }: PressableProps & { cue?: Cue }) {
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
        if (!still && Number.isFinite(x + y)) emit({ x, y }, 'spark');
        play(cue);
        onPress?.(event);
      }}
    />
  );
}
