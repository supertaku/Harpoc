import { memo, useContext, useEffect, useState } from 'react';
import { View, StyleSheet, PixelRatio } from 'react-native';
import { Canvas, Group } from '@shopify/react-native-skia';
import { Ambient, Landmark, pack, Sprite, Tiles } from './Art';
import { Still } from './Sakuga';
import { Speech, Emote } from './Speech';
import { exchange } from './conversations';
import { plaza, passers } from './plaza';

type Size = { width: number; height: number };
const costumes = passers.map((_, i) => ({ sprite: i + 6 }));

// Separate from the interactive world. These actors have costumes and paths only.
function StreetLife({ width, height }: Size) {
  const still = useContext(Still);
  const [frame, tick] = useState(0);
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => tick((n) => n + 1), 120);
    return () => clearInterval(timer);
  }, [still]);
  const density = PixelRatio.get();
  const size =
    (32 * Math.max(1, Math.round((Math.min(width * 0.093, height * 0.044) * density) / 32))) / density;
  const round = Math.floor(frame / 49);
  const moment = frame % 49;
  const pair = [9, 23, 1, 20][round % 4]!;
  const speaker = pair + (moment >= 17 ? 1 : 0);
  const [cx, cy] = passers[speaker]!;
  const text = exchange(round)[moment >= 17 ? 1 : 0];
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
        const east = span ? span > 0 !== returning : [1, 9, 14, 20, 23].includes(i);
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
      {!still && moment < 34 && (
        <View
          style={{
            position: 'absolute',
            left: Math.min(width - 114, Math.max(2, (cx * width) / 100 - 56)),
            bottom: height * (1 - cy / 100) + size - 3,
          }}
        >
          <Speech width={112} text={text} />
        </View>
      )}
      {!still &&
        moment >= 34 &&
        moment < 44 &&
        [pair, pair + 1].map((j, k) => (
          <View
            key={j}
            style={{
              position: 'absolute',
              left: (passers[j]![0] * width) / 100 - 12,
              bottom: height * (1 - cy / 100) + size - 2,
            }}
          >
            <Emote index={[0, 3, 5, 6, 2][(round + k) % 5]!} size={24} />
          </View>
        ))}
    </>
  );
}

export const LockTown = memo(function LockTown({ width, height }: Size) {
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
          <Landmark key={i} piece={piece} width={width} height={height} />
        ))}
      </Canvas>
      <Ambient piece={['cat', 57, 31, 9]} width={width} height={height} paused={false} />
      <Ambient piece={['pigeon', 40, 72, 5]} width={width} height={height} paused={false} />
      <StreetLife width={width} height={height} />
    </View>
  );
});
