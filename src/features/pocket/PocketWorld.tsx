import { useQuiet } from './QuietHours';
import { GamePress as Pressable } from './Sakuga';
import { useCallback, useContext, useRef, useState, useEffect, useMemo } from 'react';
import { Animated, PixelRatio, View, StyleSheet, Text, type GestureResponderEvent } from 'react-native';

import type { Vector2, Direction } from '../../contracts/world';
import { Scene, CloseUp } from './Art';
import { reaction, type Meeting } from './conversations';
import { useTravel, EdgePreview } from './EdgeTravel';
import { Visitors } from './Visitors';
import { Walker } from './Walker';
import { Burst, Portal, useTilt } from './Motion';
import { Still, ui, ink } from './kit';
import type { Friend } from './model';
import { boundCamera, pinchStart, pinchCamera } from './camera';
import { useEffectAt } from './Sakuga';
import { nearestCell, walkingMap } from './routes';
import type { Crowd } from './useRoam';
import { footprints, ground, exitAt } from './geography';

const spots = [
  [0.21, 0.41],
  [0.78, 0.43],
  [0.22, 0.68],
  [0.77, 0.7],
  [0.5, 0.335],
  [0.49, 0.79],
];
const doors = [
  ['north', 0.5, 0.205, '↑'],
  ['south', 0.5, 0.89, '↓'],
  ['west', 0.044, 0.5, '←'],
  ['east', 0.956, 0.5, '→'],
] as const;
type Props = {
  showBadges: boolean;
  enter: React.RefObject<Direction | undefined>;
  focus: number;
  zoom: React.RefObject<number>;
  theme: number;
  friends: Friend[];
  summon?: number;
  follow?: number;
  blocked: Record<number, number>;
  tilt: boolean;
  paused: boolean;
  positions: Record<number, Vector2>;
  claimed: ReadonlySet<number>;
  onVisitor: (sprite: number) => void;
  onTap: (f: Friend) => void;
  onMove: (friend: Friend, p: Vector2, dir?: Direction) => void;
  onGo: (dir: Direction) => void;
  onSearch: () => void;
  labels: Record<Direction, string>;
  width: number;
  height: number;
};
export function PocketWorld({
  theme,
  showBadges,
  enter,
  focus,
  zoom,
  friends,
  summon,
  follow,
  blocked,
  tilt,
  paused,
  positions,
  onTap,
  claimed,
  onVisitor,
  onMove,
  onGo,
  onSearch,
  labels,
  width: w,
  height: h,
}: Props) {
  const still = useContext(Still);
  const { active: quietHours } = useQuiet();
  const [sx, sy] = footprints[theme]!;
  const width = w * sx,
    height = h * sy;
  // Keep static Skia surfaces within mobile texture limits. Characters retain native resolution.
  const artScale = 2;
  const hitSize = Math.min(96, Math.round(Math.min(h * 0.105, w * 0.245)));
  const density = PixelRatio.get();
  // Both populations share the same integer multiple of the 32px source frame.
  const spriteSize = (32 * Math.max(1, Math.round((hitSize * 0.65 * density) / 32))) / density;
  const frame = { scene: { width, height }, viewport: { width: w, height: h } };
  const [closeUp, detail] = useState(zoom.current > 1.04);
  const [cam] = useState(() => new Animated.ValueXY());
  const [scale] = useState(() => new Animated.Value(zoom.current));
  const current = useRef({ x: 0, y: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const pinch = useRef<ReturnType<typeof pinchStart> | undefined>(undefined);
  const emit = useEffectAt();
  const travel = useTravel(w, h, paused, enter, onGo);
  const map = useMemo(() => walkingMap(theme), [theme]);
  const [crowd] = useState<Crowd>(() => new Map());
  const [dragging, setDragging] = useState<number>();
  const nextGreeting = useRef(0);
  const [talk, setTalk] = useState<Meeting>();
  const sequence = useRef(theme);
  const greet = useCallback(
    (a: number, b: number, manual = false) => {
      if (quietHours && !manual) return;
      const now = Date.now();
      if (!manual && now < nextGreeting.current) return;
      nextGreeting.current = now + 10500;
      const index = sequence.current++;
      setTalk((old) => (old && !manual ? old : { a, b, index, reply: false }));
    },
    [quietHours],
  );
  useEffect(() => {
    if (quietHours || summon !== undefined) setTalk(undefined);
  }, [quietHours, summon]);
  const slide = useTilt(tilt && !paused && !still);

  const targets = useRef<{ x: number; y: number; sprite: number }[]>([]);
  const touch = useRef<Vector2 | undefined>(undefined);
  const tiltX = useRef(0);
  useEffect(() => {
    const id = slide.x.addListener(({ value }) => {
      tiltX.current = value;
    });
    return () => slide.x.removeListener(id);
  }, [slide]);
  const points = friends.map((f, i) => {
    const [x, y] = spots[i]!;
    if (f.id === summon && !blocked[f.id]) return { x: 0.5, y: 0.51 };
    return nearestCell(map, positions[f.id] ?? { x: 0.5 + (x! - 0.5) / sx, y: 0.5 + (y! - 0.5) / sy });
  });
  function pan(x: number, y: number) {
    const camera = boundCamera(frame, zoom.current, { x, y });
    zoom.current = camera.zoom;
    detail(camera.zoom > 1.04);
    scale.setValue(camera.zoom);
    current.current = camera.translation;
    cam.setValue(current.current);
  }
  useEffect(() => {
    const i = friends.findIndex((f) => f.id === (summon ?? follow));
    const p = points[i] ?? { x: 0.5, y: 0.5 };
    const z = boundCamera(frame, zoom.current, current.current).zoom;
    pan(w / 2 - p.x * width * z, h / 2 - p.y * height * z);
  }, [w, h, theme, follow, focus]);
  useEffect(() => {
    if (!talk) return;
    const t = setTimeout(() => setTalk(talk.reply ? undefined : { ...talk, reply: true }), 1750);
    return () => clearTimeout(t);
  }, [talk]);

  function beginPinch({ nativeEvent: { touches } }: GestureResponderEvent) {
    if (touches.length < 2 || pinch.current) return;
    travel.reset();
    const [a, b] = touches;
    pinch.current = pinchStart(
      { zoom: zoom.current, translation: current.current },
      { x: a!.pageX, y: a!.pageY },
      { x: b!.pageX, y: b!.pageY },
    );
  }
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: theme === 2 ? '#7066BC' : '#62D7E3' }]}
      onStartShouldSetResponderCapture={(e) => e.nativeEvent.touches.length >= 2}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => {
        const { pageX, pageY } = e.nativeEvent;
        travel.reset();
        touch.current = { x: pageX, y: pageY };
        origin.current = { x: pageX - current.current.x, y: pageY - current.current.y };
        beginPinch(e);
      }}
      onResponderStart={beginPinch}
      onResponderMove={(e) => {
        const { touches, pageX, pageY } = e.nativeEvent;
        if (touch.current && Math.hypot(pageX - touch.current.x, pageY - touch.current.y) > 9)
          touch.current = undefined;
        if (touches.length >= 2) {
          beginPinch(e);
          const [a, b] = touches;
          const next = pinchCamera(
            frame,
            pinch.current!,
            { x: a!.pageX, y: a!.pageY },
            { x: b!.pageX, y: b!.pageY },
          );
          zoom.current = next.zoom;
          pan(next.translation.x, next.translation.y);
        } else if (!pinch.current) {
          const x = pageX - origin.current.x,
            y = pageY - origin.current.y;
          pan(x, y);
          travel.track({ x: x - current.current.x, y: y - current.current.y });
        }
      }}
      onResponderTerminate={() => {
        travel.reset();
        pinch.current = undefined;
      }}
      onResponderRelease={() => {
        travel.reset();
        const start = pinch.current;
        pinch.current = undefined;
        if (start) {
          if (!still && Math.abs(start.zoom - zoom.current) > 0.05)
            emit(
              {
                x: current.current.x + start.anchor.x * zoom.current,
                y: current.current.y + start.anchor.y * zoom.current,
              },
              'ring',
            );
          return;
        }
        if (touch.current && !paused) {
          const { x, y } = touch.current;
          let best = Math.max(21, spriteSize * zoom.current * 0.46),
            found: number | undefined;
          for (const npc of targets.current) {
            const distance = Math.hypot(
              x - current.current.x - (npc.x + tiltX.current) * zoom.current,
              y - current.current.y - npc.y * zoom.current,
            );
            if (distance < best) {
              best = distance;
              found = npc.sprite;
            }
          }
          if (found !== undefined) onVisitor(found);
        }
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, travel.style]}>
        <Animated.View
          style={{
            width,
            height,
            transformOrigin: 'top left',
            transform: [...cam.getTranslateTransform(), { scale }],
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: width / artScale,
              height: height / artScale,
              transformOrigin: 'top left',
              transform: [{ scale: artScale }],
            }}
          >
            <Scene theme={theme} width={width / artScale} height={height / artScale} paused={paused} />
          </View>
          <CloseUp.Provider value={closeUp}>
            <Visitors
              arriving={summon !== undefined}
              quiet={quietHours || paused || dragging !== undefined || !!talk || summon !== undefined}
              slide={slide}
              targets={targets}
              claimed={claimed}
              size={spriteSize}
              theme={theme}
              width={width}
              height={height}
              map={map}
              camera={current}
              zoom={zoom}
              paused={paused}
              crowd={crowd}
            />
            {doors.map(([d, x, y, arrow]) => (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityLabel={labels[d]}
                onPress={() => onGo(d)}
                style={[
                  ui.center,
                  { position: 'absolute', left: x * width - 22, top: y * height - 22, width: 44, height: 44 },
                ]}
              >
                <Text
                  style={[
                    ui.name,
                    {
                      borderRadius: 12,
                      color: ink,
                      paddingHorizontal: 7,
                      backgroundColor: '#FFF9E8DE',
                      fontSize: 24,
                    },
                  ]}
                >
                  {arrow}
                </Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Summon a resident"
              onPress={onSearch}
              style={{ position: 'absolute', left: width / 2 - 50, top: height / 2 - 23 }}
            >
              <Portal active={summon !== undefined} />
            </Pressable>
            {summon !== undefined && !still && !quietHours && (
              <View
                pointerEvents="none"
                style={{ position: 'absolute', left: width / 2, top: height / 2 - 30 }}
              >
                <Burst key={focus + '-' + summon} />
              </View>
            )}
            {friends.map((friend, i) => (
              <Walker
                key={friend.id === summon ? 'summon-' + focus : friend.id}
                point={points[i]!}
                zoom={zoom}
                camera={current}
                map={map}
                crowd={crowd}
                greet={greet}
                width={width}
                height={height}
                size={spriteSize}
                hitSize={hitSize}
                onEdge={(dx, dy) => {
                  const old = current.current;
                  pan(old.x + dx, old.y + dy);
                  return { x: old.x - current.current.x, y: old.y - current.current.y };
                }}
                friend={friend}
                showBadges={showBadges}
                tilt={slide}
                seconds={blocked[friend.id] ?? 0}
                paused={paused}
                centered={friend.id === summon}
                onTap={() => onTap(friend)}
                drag={dragging === friend.id}
                setDragging={setDragging}
                chat={
                  summon !== undefined || paused || dragging !== undefined
                    ? undefined
                    : reaction(talk, friend.id)?.split(quietHours ? ' ' : '\n')[0]
                }
                peer={talk && crowd.get(talk.a === friend.id ? talk.b : talk.a)?.point}
                onDrop={(p) => {
                  const dir = exitAt(p);
                  if (dir) {
                    onMove(friend, p, dir);
                    return;
                  }
                  const next = ground(theme, p);
                  const locations = friends.map((f, k) => crowd.get(f.id)?.point ?? points[k]!);
                  const j = locations.findIndex(
                    (q, k) =>
                      k !== i &&
                      !blocked[friends[k]!.id] &&
                      Math.hypot((q.x - next.x) * width, (q.y - next.y) * height) < 77,
                  );
                  if (j >= 0) {
                    const other = locations[j]!;
                    greet(friend.id, friends[j]!.id, true);
                    next.x = other.x + (other.x > 0.5 ? -78 : 78) / width;
                  }
                  onMove(friend, nearestCell(map, ground(theme, next)));
                }}
              />
            ))}
          </CloseUp.Provider>
        </Animated.View>
      </Animated.View>
      {travel.pending && (
        <EdgePreview key={travel.pending.since} request={travel.pending} name={labels[travel.pending.dir]} />
      )}
    </View>
  );
}
