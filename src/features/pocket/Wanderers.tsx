import { useContext, useEffect, useState, memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Atlas, FilterMode, Skia, useImage } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import type { Lane } from './locals';
import { passerAt } from './locals';
import { Ambient } from './Art';
import { Pip } from './Speech';
import { Still } from './Sakuga';
import { useQuiet } from './QuietHours';

type Props = {
  lanes: readonly Lane[];
  width: number;
  height: number;
  size: number;
  paused: boolean;
  theme?: number;
  // On the lock screen Pip already stands in front, big as life.
  petsOnly?: boolean;
};

const Puppy = memo(function Puppy({ size, frame, left }: { size: number; frame: number; left: boolean }) {
  const sheet = useImage(require('../../../assets/pocket/puppy.png'));
  return (
    <View style={{ width: size, height: size, transform: [{ scaleX: left ? -1 : 1 }] }}>
      <Canvas style={StyleSheet.absoluteFill}>
        {sheet && (
          <Atlas
            image={sheet}
            sprites={[Skia.XYWHRect(frame * 32, 0, 32, 32)]}
            transforms={[Skia.RSXform(size / 32, 0, 0, 0)]}
            sampling={{ filter: FilterMode.Nearest }}
          />
        )}
      </Canvas>
    </View>
  );
});

export const Wanderers = memo(function Wanderers({ lanes, width, height, size, paused, theme = 0, petsOnly = false }: Props) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const [tick, next] = useState(0);
  useEffect(() => {
    if (still || paused) return;
    const timer = setInterval(() => next((n) => n + 1), quiet ? 220 : 130);
    return () => clearInterval(timer);
  }, [still, paused, quiet]);
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {lanes.map((lane, index) => {
        const actor = passerAt(lane, tick, width);
        const moving = !still && actor.walking;
        const facingLeft = !actor.forward && !actor.vertical;
        if (petsOnly && index === 0) return null;
        return index === 0 ? (
          <View
            key={index}
            style={{ position: 'absolute', left: actor.x * width - size / 2, top: actor.y * height - size }}
          >
            {/* Between walks Pip says hello, and dozes off during Quiet Hours. */}
            <Pip size={size} hold={paused} walking={moving} facingLeft={facingLeft}
              act={moving ? undefined : quiet ? 'nap' : tick % 60 < 22 ? 'wave' : undefined} />
          </View>
        ) : index === 1 ? (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: actor.x * width - size * 0.35,
              top: actor.y * height - size * 0.7,
            }}
          >
            <Puppy size={size * 0.7} frame={moving ? tick % 4 : 0} left={facingLeft} />
          </View>
        ) : (
          <Ambient
            key={index}
            piece={[theme % 2 ? 'pigeon' : 'cat', actor.x * 100, actor.y * 100, (size * 85) / width]}
            width={width}
            height={height}
            paused={paused || still}
            facingLeft={facingLeft}
          />
        );
      })}
    </View>
  );
});
