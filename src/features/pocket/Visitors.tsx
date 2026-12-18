import { memo, useContext, useEffect, useMemo, useState } from 'react';
import { Animated, View, StyleSheet } from 'react-native';
import { pack, Sprite } from './Art';
import { Still } from './Sakuga';
import { passerAt, pedestrianLanes } from './locals';
import type { WalkingMap } from './routes';
import type { Crowd } from './useRoam';
import type { Vector2 } from '../../contracts/world';
import { Emote } from './Speech';

type Props = {
  slide: Animated.ValueXY;
  claimed: ReadonlySet<number>;
  targets: React.RefObject<{ x: number; y: number; sprite: number }[]>;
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
  slide,
  claimed,
  targets,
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
  const lanes = useMemo(
    () => pedestrianLanes(map, theme).filter((l) => !claimed.has(l.look.sprite)),
    [map, theme, claimed],
  );
  useEffect(() => {
    if (!pack || paused) return;
    const timer = setInterval(() => step((n) => n + 1), still ? 180 : 115);
    return () => clearInterval(timer);
  }, [paused, still]);

  const t = still ? 0 : tick;
  const residents = Array.from(crowd.values());
  const people = lanes.map((l) => passerAt(l, t, width));
  useEffect(() => {
    targets.current = pack
      ? people.map(({ x, y }, i) => ({
          x: x * width,
          y: y * height - size * 0.35,
          sprite: lanes[i]!.look.sprite,
        }))
      : [];
  }, [targets, people, lanes, width, height, size]);
  if (!pack) return null;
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
          <Animated.View
            key={look.sprite}
            style={{
              position: 'absolute',
              transform: [
                ...slide.getTranslateTransform(),
                { rotate: slide.x.interpolate({ inputRange: [-54, 54], outputRange: ['-9deg', '9deg'] }) },
              ],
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
          </Animated.View>
        );
      })}
    </View>
  );
});
