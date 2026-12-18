import { useQuiet } from './QuietHours';
import { useContext, useEffect, useState } from 'react';
import { slideOffset } from './tilt';
import { Animated, Easing, View, Platform } from 'react-native';
import { Canvas, Path } from '@shopify/react-native-skia';
import { Accelerometer } from 'expo-sensors';
import { Still } from './kit';

// Native adaptation of Sakuga VFX core.js burst() and back(), MIT.
// https://github.com/finktheartist/sakuga-vfx • assets/pocket/Sakuga-LICENSE
function star(radius: number, turn: number) {
  return (
    Array.from({ length: 26 }, (_, i) => {
      const a = turn + (Math.PI * i) / 13;
      const r = radius * (i % 2 ? 0.42 : 0.95 + 0.19 * Math.sin(i * 5));
      return (i ? 'L' : 'M') + (80 + Math.cos(a) * r) + ' ' + (80 + Math.sin(a) * r);
    }).join(' ') + 'Z'
  );
}
const back = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
export function Burst() {
  const [k] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const tween = Animated.timing(k, {
      toValue: 1,
      duration: 490,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    tween.start();
    return () => tween.stop();
  }, [k]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: -80,
        left: -80,
        opacity: k.interpolate({ inputRange: [0, 0.38, 1], outputRange: [1, 1, 0] }),
        transform: [
          { scale: k.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1.16], easing: back }) },
        ],
      }}
    >
      <Canvas style={{ width: 160, height: 160 }}>
        <Path path={star(66, 0.19)} color="#FFB538" />
        <Path path={star(54, 0)} color="#FFFBC7" />
      </Canvas>
    </Animated.View>
  );
}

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

export function useTilt(active: boolean) {
  const [tilt] = useState(() => new Animated.ValueXY());
  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let subscription: ReturnType<typeof Accelerometer.addListener> | undefined;
    let previous = 0;
    void Accelerometer.isAvailableAsync()
      .then((available) => {
        if (disposed || !available) return;
        Accelerometer.setUpdateInterval(80);
        subscription = Accelerometer.addListener(({ x }) => {
          const target = slideOffset(x, Platform.OS === 'android');
          if ((Math.abs(target - previous) < 2 && target !== 0) || previous === target) return;
          previous = target;
          Animated.spring(tilt.x, {
            toValue: target,
            stiffness: 150,
            damping: 16,
            mass: 0.86,
            useNativeDriver: true,
            isInteraction: false,
          }).start();
        });
      })
      .catch(() => {});
    return () => {
      disposed = true;
      subscription?.remove();
      tilt.stopAnimation();
      tilt.setValue({ x: 0, y: 0 });
    };
  }, [active, tilt]);
  return tilt;
}

export function Portal({ active }: { active: boolean }) {
  const { active: quiet } = useQuiet();
  const y = useFloat(!quiet);
  return (
    <View style={{ width: 100, height: 52, alignItems: 'center', justifyContent: 'center' }}>
      {active && quiet && (
        <View
          style={{
            position: 'absolute',
            width: 125,
            height: 74,
            backgroundColor: '#9BFFF777',
            borderRadius: 50,
          }}
        />
      )}
      {['#66494D', '#F2A958', '#FFF0A8', '#287976', '#67ECE2', '#D8FFF2'].map((backgroundColor, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            backgroundColor,
            width: 98 - i * 9,
            height: 48 - i * 5,
            bottom: i * 4,
            borderRadius: 60,
            borderWidth: i === 0 || i === 3 ? 2 : 0,
            borderColor: '#493D3A',
          }}
        />
      ))}
      {!active && (
        <Animated.Text
          style={{
            fontSize: 34,
            color: '#FFFDF1',
            textShadowColor: '#0C9086',
            textShadowRadius: 3,
            textShadowOffset: { width: 0, height: 2 },
            transform: [{ translateY: y }],
          }}
        >
          ✦
        </Animated.Text>
      )}
    </View>
  );
}
