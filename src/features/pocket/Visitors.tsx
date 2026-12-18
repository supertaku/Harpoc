import { giveSpace, restEnd, type Stroller } from './courtesy';
import { propsFor } from './scenery';
import { useQuiet } from './QuietHours';
import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, View, StyleSheet, PixelRatio } from 'react-native';
import { pack, Sprite } from './Art';
import { Still } from './Sakuga';
import { pedestrianLanes, animalLanes } from './locals';
import { socialParties, socialPartyAt } from './social';
import type { WalkingMap } from './routes';
import type { Crowd } from './useRoam';
import type { Vector2 } from '../../contracts/world';
import { ambientLine, type AmbientLine } from './conversations';
import { Speech, Emote } from './Speech';
import { Wanderers } from './Wanderers';

type Props = {
  claimed: ReadonlySet<number>;
  targets: React.RefObject<{ x: number; y: number; sprite: number }[]>;
  size: number;
  width: number;
  height: number;
  theme: number;
  map: WalkingMap;
  paused: boolean;
  quiet: boolean;
  arriving: boolean;
  crowd: Crowd;
  camera: React.RefObject<Vector2>;
  zoom: React.RefObject<number>;
};

export const Visitors = memo(function Visitors({
  claimed,
  targets,
  size,
  width,
  height,
  theme,
  map,
  paused,
  quiet,
  arriving,
  crowd,
  camera,
  zoom,
}: Props) {
  const still = useContext(Still);
  const { active: resting } = useQuiet();
  const prior = useRef(new Map<number, Stroller>());
  const [tick, step] = useState(0);
  const lanes = useMemo(() => pedestrianLanes(map, theme), [map, theme]);
  const animalRoutes = useMemo(() => animalLanes(lanes), [lanes]);
  const parties = useMemo(
    () =>
      socialParties(
        lanes.filter((lane) => !animalRoutes.includes(lane)),
        theme,
      ),
    [lanes, animalRoutes, theme],
  );
  const ends = useMemo(() => {
    const pieces = propsFor(theme);
    return parties.map((party) => restEnd(party, pieces));
  }, [parties, theme]);
  useEffect(() => {
    if (!pack || paused) return;
    const timer = setInterval(() => step((n) => n + 1), still ? 180 : resting ? 155 : 115);
    return () => clearInterval(timer);
  }, [paused, still, resting]);

  const residents = Array.from(crowd.values());
  const occupied = residents.map((person) => person.point);
  const people = parties.flatMap((party, i) =>
    giveSpace(
      party,
      socialPartyAt(party, tick, width, height, size, claimed, still),
      prior.current,
      occupied,
      width,
      height,
      size,
      tick,
      resting,
      ends[i]!,
      still,
      arriving,
    ),
  );
  useEffect(() => {
    prior.current = new Map(people.map((p) => [p.look.sprite, p]));
  }, [people]);
  const density = PixelRatio.get();
  const spriteSize = (scale: number) =>
    (32 * Math.max(1, Math.round((size * scale * density) / 32))) / density;
  const onscreen = people
    .filter(({ x, y }) => {
      const u = x * width * zoom.current + camera.current.x,
        v = y * height * zoom.current + camera.current.y;
      return u >= -100 && u <= width / 3 + 100 && v >= -80 && v <= height / 3 + 150;
    })
    .sort((a, b) => a.y - b.y);
  useEffect(() => {
    targets.current = pack
      ? people
          .filter((p) => !arriving || !p.yielding)
          .map(({ x, y, look, scale, hop }) => ({
            x: x * width,
            y: y * height - spriteSize(scale) * 0.35 - hop,
            sprite: look.sprite,
          }))
      : [];
  }, [targets, people, width, height, size, density]);
  const bubbles: Vector2[] = [];
  const [line, setLine] = useState<AmbientLine>();
  const eligible = onscreen.filter(({ x, y, speech, emote, look, yielding }) => {
    if (yielding || arriving) return false;
    if (look.sprite !== line?.sprite && !speech && emote === undefined) return false;
    const px = x * width,
      py = y * height;
    const z = zoom.current;
    const u = px * z + camera.current.x,
      v = py * z + camera.current.y;
    const margin = (speech || look.sprite === line?.sprite ? 59 : 14) * z;
    if (u < margin || u > width / 3 - margin || v < 92 + (size + 40) * z || v > height / 3 - 80) return false;
    const nearResident = residents.some(
      ({ point }) =>
        Math.abs(point.x * width - px) < 37 && py - point.y * height < 24 && py - point.y * height > -78,
    );
    if (nearResident || bubbles.some((point) => Math.abs(point.x - px) < 115 && Math.abs(point.y - py) < 69))
      return false;
    bubbles.push({ x: px, y: py });
    return true;
  });
  const candidate = eligible.find((p) => p.speech);
  useEffect(() => {
    const next = candidate?.speech ? { sprite: candidate.look.sprite, text: candidate.speech } : undefined;
    setLine((old) => ambientLine(old, next, tick, still || quiet));
  }, [tick, still, quiet, candidate?.look.sprite, candidate?.speech]);
  if (!pack) return null;
  const speaker = !quiet && line && eligible.find((p) => p.look.sprite === line.sprite);
  const speaking = eligible.filter((p) => p !== speaker && p.emote !== undefined).slice(0, 2);
  if (speaker && line) speaking.push({ ...speaker, speech: line.text });
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Wanderers
        lanes={animalRoutes}
        width={width}
        height={height}
        size={size}
        paused={paused}
        theme={theme}
      />
      {onscreen.map(({ look, x, y, walking, direction, frame, scale, hop, tilt, seated, yielding }) => {
        const px = x * width,
          py = y * height;
        const personSize = spriteSize(scale);
        return (
          <Animated.View
            key={look.sprite}
            style={{
              position: 'absolute',
              opacity: arriving && yielding ? 0.55 : 1,
              left: Math.round(px - personSize / 2),
              top: Math.round(py - personSize),
            }}
          >
            <View
              style={{
                position: 'absolute',
                width: personSize * 0.52,
                height: 6,
                bottom: -1,
                left: personSize * 0.24,
                backgroundColor: '#271B323D',
                borderRadius: 20,
              }}
            />
            <View style={{ transform: [{ translateY: -hop }, { rotate: `${tilt}deg` }] }}>
              <Sprite
                seated={seated}
                size={personSize}
                friend={look}
                direction={direction}
                walking={walking}
                frame={frame}
              />
            </View>
          </Animated.View>
        );
      })}
      {speaking.map(({ look, x, y, scale, hop, speech, emote }) => (
        <Animated.View
          key={`speech-${look.sprite}`}
          style={{
            position: 'absolute',
            left: Math.round(x * width - (speech ? 56 : 12)),
            bottom: height - Math.round(y * height - spriteSize(scale) - hop + 3),
          }}
        >
          {speech ? <Speech text={speech} width={112} /> : <Emote index={emote!} size={24} />}
        </Animated.View>
      ))}
    </View>
  );
});
