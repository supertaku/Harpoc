import { memo, useContext, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { pack, Sprite } from './Art';
import { Still } from './Sakuga';
import { passerAt, pedestrianLanes } from './locals';
import type { WalkingMap } from './routes';
import type { Crowd } from './useRoam';
import type { Vector2 } from '../../contracts/world';
import { Emote } from './Speech';

type Props = {
  size: number;
  width: number;
  height: number;
  theme: number;
  map: WalkingMap;
  paused: boolean;
  crowd: Crowd;
  camera: React.RefObject<Vector2>;
  zoom: React.RefObject<number>;
};

export const Visitors = memo(function Visitors({
  size,
  width,
  height,
  theme,
  map,
  paused,
  crowd,
  camera,
  zoom,
}: Props) {
  const still = useContext(Still);
  const [tick, step] = useState(0);
  const lanes = useMemo(() => pedestrianLanes(map, theme), [map, theme]);
  useEffect(() => {
    if (!pack || paused) return;
    const timer = setInterval(() => step((n) => n + 1), still ? 180 : 115);
    return () => clearInterval(timer);
  }, [paused, still]);
  if (!pack) return null;
  const t = still ? 0 : tick;
  const residents = Array.from(crowd.values());
  const people = lanes.map((l) => passerAt(l, t, width));
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {lanes.map(({ look }, i) => {
        const { x, y, walking, forward, vertical } = people[i]!;
        const px = x * width,
          py = y * height;
        const u = px * zoom.current + camera.current.x,
          v = py * zoom.current + camera.current.y;
        if (u < -100 || u > width / 3 + 100 || v < -80 || v > height / 3 + 150) return null;
        const meeting =
          !still &&
          !walking &&
          t % 52 < 18 &&
          people.some(
            (other, k) =>
              i !== k && Math.abs(other.y - y) * height < 44 && Math.abs(other.x - x) * width < 88,
          );
        const near = residents.some(
          ({ point }) =>
            Math.abs(point.x * width - px) < 37 && py - point.y * height < 24 && py - point.y * height > -78,
        );
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: Math.round(px - size / 2),
              top: Math.round(py - size),
            }}
          >
            <View
              style={{
                position: 'absolute',
                width: size * 0.52,
                height: 6,
                bottom: -1,
                left: size * 0.24,
                backgroundColor: '#271B323D',
                borderRadius: 20,
              }}
            />
            <Sprite
              size={size}
              friend={look}
              direction={
                walking && !still
                  ? vertical
                    ? forward
                      ? 'south'
                      : 'north'
                    : forward
                      ? 'east'
                      : 'west'
                  : 'south'
              }
              walking={walking && !still}
              frame={i + (walking ? t : Math.floor(t / 7))}
            />
            {meeting && !near && (
              <View style={{ position: 'absolute', left: size / 2 - 12, top: -24 }}>
                <Emote index={[0, 2, 3, 5, 6, 7][(i + Math.floor(t / 52)) % 6]!} size={24} />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
});
