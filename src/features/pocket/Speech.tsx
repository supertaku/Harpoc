import { useContext, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import {
  Atlas,
  Skia,
  FilterMode,
  useImage,
} from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { textureSourceFor } from '../../assets/textureSources';
import { Bubble } from './PipSays';
import { Still } from './Sakuga';
import { ui } from './kit';

// Cells of pip.png: front, blink, talk, four steps, two waves, point, two naps, two cheers.
const acts = { wave: [7, 8], point: [9], nap: [10, 11], cheer: [12, 13] } as const;
export type PipAct = keyof typeof acts;

export function Pip({
  size = 48,
  roam = false,
  talking = false,
  walking: moving,
  facingLeft,
  act,
  hold = false,
}: {
  act?: PipAct;
  hold?: boolean;
  size?: number;
  roam?: boolean;
  talking?: boolean;
  walking?: boolean;
  facingLeft?: boolean;
}) {
  const still = useContext(Still);
  const [tick, next] = useState(0);
  useEffect(() => {
    if (still || hold) return;
    const id = setInterval(() => next((n) => (n + 1) % 88), 125);
    return () => clearInterval(id);
  }, [still, roam, talking, hold]);
  const sheet = useImage(require('../../../assets/pocket/pip.png'));
  const t = still || !roam || talking ? 0 : tick;
  const walking = !still && (moving ?? ((t >= 22 && t < 38) || (t >= 50 && t < 66)));
  const left = facingLeft ?? (t >= 50 && t < 66);
  const poses = act && acts[act];
  const frame = walking
    ? 3 + (tick % 4)
    : poses
      ? poses[still ? 0 : Math.floor(tick / (act === 'nap' ? 8 : 2)) % poses.length]!
    : talking && !still && tick % 3 === 0
      ? 2
      : !still && (tick === 15 || tick === 70)
        ? 1
        : 0;
  // He stands still most of the time, so draw him only when his pose changes.
  const drawn = useMemo(() => (
    <Canvas style={StyleSheet.absoluteFill}>
      {sheet && (
        <Atlas
          image={sheet}
          sprites={[Skia.XYWHRect(frame * 64, 0, 64, 64)]}
          transforms={[Skia.RSXform(size / 64, 0, 0, 0)]}
          sampling={{ filter: FilterMode.Nearest }}
        />
      )}
    </Canvas>
  ), [sheet, frame, size]);
  const x = Math.max(0, Math.min(16, t - 22, 66 - t)) * Math.min(42, size) * 0.054;
  return (
    <View
      pointerEvents="none"
      style={{ width: size, height: size, transform: [{ translateX: x }, { scaleX: left && !act ? -1 : 1 }] }}
    >
      {drawn}
    </View>
  );
}

// What characters say: the same cream bubble Pip uses, small and centred over their head.
export function Speech({ text, width }: { text: string; width: number }) {
  const still = useContext(Still);
  return (
    <Animated.View pointerEvents="none" entering={still ? undefined : FadeIn.delay(80).duration(140)}>
      <Bubble tail="down" tailAt={0.5} style={{ width, paddingTop: 5, paddingBottom: 17, paddingHorizontal: 9 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[ui.name, { fontSize: 13, textAlign: 'center' }]}>
          {text}
        </Text>
      </Bubble>
    </Animated.View>
  );
}

export function Emote({ index, size = 30 }: { index: number; size?: number }) {
  const image = useImage(textureSourceFor('limezu', 'environment.emotes.sheet') ?? null);
  return (
    <Canvas style={{ width: size, height: size }}>
      {image && (
        <Atlas
          image={image}
          sprites={[Skia.XYWHRect(index * 16, 0, 16, 16)]}
          transforms={[Skia.RSXform(size / 16, 0, 0, 0)]}
          sampling={{ filter: FilterMode.Nearest }}
        />
      )}
    </Canvas>
  );
}
