import { useQuiet } from './QuietHours';
import { Lighting } from './Lighting';
import { memo, useContext, useEffect, useState } from 'react';
import { View, StyleSheet, PixelRatio } from 'react-native';
import { Group } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Landmark, pack, Sprite, Tiles } from './Art';
import { wardrobe } from './model';
import { Still } from './Sakuga';
import { Emote } from './Speech';
import { plaza, passers } from './plaza';
import { Wanderers } from './Wanderers';
import type { Lane } from './locals';

type Size = { width: number; height: number };
const costumes = passers.map((_, i) => ({ sprite: wardrobe + i + 6 }));
const animalRoutes: Lane[] = [
  { a: { x: 0.1, y: 0.7 }, b: { x: 0.43, y: 0.7 }, look: { sprite: 1 } },
  { a: { x: 0.42, y: 0.32 }, b: { x: 0.64, y: 0.32 }, look: { sprite: 2 } },
  { a: { x: 0.61, y: 0.73 }, b: { x: 0.88, y: 0.73 }, look: { sprite: 3 } },
];

// Separate from the interactive world. These actors have costumes and paths only.
function StreetLife({ width, height }: Size) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const [frame, tick] = useState(0);
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => tick((n) => n + 1), quiet ? 220 : 120);
    return () => clearInterval(timer);
  }, [still, quiet]);
  const density = PixelRatio.get();
  const size =
    (32 * Math.max(1, Math.round((Math.min(width * 0.093, height * 0.044) * density) / 32))) / density;
  const round = Math.floor(frame / 49);
  const moment = frame % 49;
  const pair = [6, 15, 1, 13][round % 4]!;
  return (
    <>
      {passers.map(([x, y, span], i) => {
        const steps = Math.max(1, Math.round((Math.abs(span) * width) / (240 + (i % 4) * 45)));
        const half = steps + 12 + (i % 11);
        const time = (frame + i * 23) % (half * 2);
        const returning = time >= half;
        const t = Math.min(1, (time % half) / steps);
        const moving = !still && !!span && t < 1;
        const pos = x + span * (returning ? 1 - t : t);
        const east = span ? span > 0 !== returning : [1, 6, 9, 13, 15].includes(i);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: Math.round((pos * width) / 100 - size / 2),
              top: Math.round((y * height) / 100 - size),
            }}
          >
            <Sprite
              friend={costumes[i]!}
              size={size}
              direction={moving || !span ? (east ? 'east' : 'west') : 'south'}
              walking={moving}
              frame={i + (moving ? frame : Math.floor(frame / 6))}
            />
          </View>
        );
      })}
      {!still &&
        moment >= 10 &&
        moment < (quiet ? 16 : 24) &&
        [pair, pair + 1].map((j, k) => (
          <View
            key={j}
            style={{
              position: 'absolute',
              left: (passers[j]![0] * width) / 100 - 12,
              bottom: height * (1 - passers[j]![1] / 100) + size - 2,
            }}
          >
            <Emote index={[0, 3, 5, 6, 2][(round + k) % 5]!} size={24} />
          </View>
        ))}
    </>
  );
}

export const LockTown = memo(function LockTown({ width, height }: Size) {
  const still = useContext(Still);
  if (!pack) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Tiles id="terrain.grass.default" width={width} height={height} />
        <Group clip={{ x: 0, y: height * 0.11, width, height: height * 0.29 }}>
          <Tiles id="terrain.path.stone" width={width} height={height} />
        </Group>
        <Group clip={{ x: 0, y: height * 0.4, width, height: height * 0.2 }}>
          <Tiles id="terrain.town.water" width={width} height={height} />
        </Group>
        <Group clip={{ x: 0, y: height * 0.65, width, height: height * 0.35 }}>
          <Tiles id="terrain.town.pale" width={width} height={height} />
        </Group>
        <Group clip={{ x: 0, y: height * 0.81, width, height: height * 0.1 }}>
          <Tiles id="terrain.path.stone" width={width} height={height} />
        </Group>
        <Group clip={{ x: width * 0.16, y: height * 0.394, width: width * 0.68, height: height * 0.263 }}>
          <Tiles id="terrain.town.pier" width={width} height={height} />
        </Group>
        {plaza.map((piece, i) => (
          <Landmark key={i} piece={piece} width={width} height={height} paused={still} />
        ))}
      </Canvas>
      <Lighting width={width} height={height} pieces={plaza} plaza />
      <StreetLife width={width} height={height} />
      <Wanderers
        lanes={animalRoutes}
        width={width}
        height={height}
        size={Math.min(width * 0.1, height * 0.055)}
        paused={false}
        petsOnly
      />
    </View>
  );
});
