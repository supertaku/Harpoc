import { useQuiet } from './QuietHours';
import { useContext, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type GestureResponderHandlers,
} from 'react-native';
import { type Direction, type Vector2 } from '../../contracts/world';
import { Badge, BadgeMarker, Still, ui, ink } from './kit';
import { heading, type Friend } from './model';
import { protest } from './conversations';
import { Speech } from './Speech';
import { Sprite } from './Art';
import { Flourish } from './Sakuga';
import { useRoam, type Crowd } from './useRoam';
import type { WalkingMap } from './routes';
import { useFloat } from './Motion';
import { useHeld } from './held';

export function Walker({
  friend,
  showBadges,
  point,
  width,
  height,
  onTap,
  drag,
  setDragging,
  onDrop,
  seconds,
  paused,
  centered,
  chat,
  peer,
  onEdge,
  size,
  hitSize,
  map,
  crowd,
  greet,
  zoom,
  camera,
}: {
  map: WalkingMap;
  crowd: Crowd;
  greet: (a: number, b: number) => void;
  zoom: React.RefObject<number>;
  camera: React.RefObject<Vector2>;
  onEdge: (dx: number, dy: number) => Vector2;
  size: number;
  hitSize: number;
  friend: Friend;
  showBadges: boolean;
  point: Vector2;
  width: number;
  height: number;
  onTap: () => void;
  drag: boolean;
  setDragging: (id: number | undefined) => void;
  onDrop: (p: Vector2, finger: Vector2) => void;
  seconds: number;
  paused: boolean;
  centered: boolean;
  chat?: string;
  peer?: Vector2;
}) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const [pos] = useState(() => new Animated.ValueXY());
  const [direction, turn] = useState<Direction>('south');
  const [pickup, count] = useState(0);
  const [pull] = useState(() => new Animated.Value(0));
  const [kick] = useState(() => new Animated.Value(0));
  const [spawn] = useState(() => new Animated.Value(centered && !still ? 0 : 1));
  useEffect(() => {
    if (!centered || still) {
      spawn.setValue(1);
      return;
    }
    spawn.setValue(0);
    const enter = Animated.sequence([
      Animated.delay(90),
      quiet
        ? Animated.timing(spawn, { toValue: 1, duration: 450, useNativeDriver: true })
        : Animated.spring(spawn, {
            toValue: 1,
            damping: 11,
            stiffness: 160,
            mass: 0.7,
            useNativeDriver: true,
          }),
    ]);
    enter.start();
    return () => enter.stop();
  }, [centered, still, spawn, quiet]);
  const [frame, tick] = useState(0);
  const running = seconds > 0;
  const [held, hold] = useState(false);
  const roam = useRoam(
    friend.id,
    point,
    map,
    crowd,
    width,
    height,
    still || running || paused || held || centered || !!chat,
    greet,
    quiet,
  );
  const walk = running || drag || !!roam.direction;
  const bob = useFloat(!paused && !drag && !quiet, 1100 + (friend.sprite % 6) * 100);
  const screen = useWindowDimensions();
  useEffect(() => {
    if (!drag) return;
    count(0);
    const timer = setInterval(() => count((n) => n + 1), 1300);
    return () => clearInterval(timer);
  }, [drag]);
  useEffect(() => {
    if (still || paused) {
      pull.setValue(0);
      kick.setValue(0);
      return;
    }
    const spring = Animated.spring(pull, {
      toValue: drag ? 1 : 0,
      stiffness: 380,
      damping: 13,
      mass: 0.75,
      useNativeDriver: true,
      isInteraction: false,
    });
    spring.start();
    if (!drag) return () => spring.stop();
    const tug = (toValue: number) =>
      Animated.timing(kick, {
        toValue,
        duration: 90 + (friend.id % 4) * 12,
        useNativeDriver: true,
        isInteraction: false,
      });
    const loop = Animated.loop(Animated.sequence([tug(1), tug(-1)]), {
      iterations: -1,
      resetBeforeIteration: false,
    });
    loop.start();
    return () => {
      spring.stop();
      loop.stop();
      kick.setValue(0);
    };
  }, [drag, still, paused, friend.id, kick, pull]);
  const finger = useRef({ x: 0, y: 0 });
  const start = useRef({ x: 0, y: 0 });
  const x = point.x * width,
    y = point.y * height;
  useEffect(() => {
    if (!drag) return;
    const timer = setInterval(() => {
      const p = finger.current;
      const change = onEdge(
        p.x < 48 ? 15 : p.x > screen.width - 48 ? -15 : 0,
        p.y < 96 ? 18 : p.y > screen.height - 90 ? -18 : 0,
      );
      start.current.x -= change.x;
      start.current.y -= change.y;
      pos.setValue({ x: (p.x - start.current.x) / zoom.current, y: (p.y - start.current.y) / zoom.current });
    }, 32);
    return () => clearInterval(timer);
  }, [drag, onEdge, screen.width, screen.height, pos]);
  useEffect(() => {
    if (still || paused) return;
    const timer = setInterval(() => tick((n) => n + 1), drag ? 65 : walk ? 95 : 690);
    return () => clearInterval(timer);
  }, [walk, drag, still, paused]);
  useEffect(() => {
    if (!running || still || paused) return;
    const move = (a: number, b: number) =>
      Animated.timing(pos, {
        toValue: { x: a * width - x, y: b * height - y },
        duration: 360,
        isInteraction: false,
        useNativeDriver: true,
      });
    const loop = Animated.loop(
      Animated.sequence([
        move(0.84, 0.41),
        move(0.15, 0.7),
        move(0.84, 0.73),
        move(0.15, 0.39),
        move(point.x, point.y),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pos.setValue({ x: 0, y: 0 });
    };
  }, [running, still, paused, width, height, x, y, pos, point.x, point.y]);
  const delta = (event: GestureResponderEvent) => ({
    x: event.nativeEvent.pageX - start.current.x,
    y: event.nativeEvent.pageY - start.current.y,
  });
  const end = () => {
    pos.setValue({ x: 0, y: 0 });
    hold(false);
    setDragging(undefined);
    turn('south');
  };
  const resting = !drag && !chat && !running && !still ? roam.resting : undefined;
  const speaking = drag || !!chat;
  const facing = running
    ? (frame % 8 < 4 ? 'east' : 'west')
    : drag
      ? (direction === 'east' ? 'west' : direction === 'west' ? 'east' : 'south')
      : chat && peer
        ? heading((peer.x - roam.agent.point.x) * width, (peer.y - roam.agent.point.y) * height)
        : (roam.direction ?? direction);
  // Under an open panel everyone freezes mid-step.
  const pose = useHeld({ direction: facing, frame, walking: walk && !still, resting }, paused);
  const separateHead = !!friend.head && friend.head === friend.badge;
  const balloonX = drag ? finger.current.x : camera.current.x + roam.agent.point.x * width * zoom.current;
  const margin = (drag ? 79 : chat?.includes(' ') ? 56 : 24) * zoom.current;
  const shift =
    speaking && balloonX >= 0 && balloonX <= screen.width
      ? (Math.max(margin, Math.min(screen.width - margin, balloonX)) - balloonX) / zoom.current
      : 0;
  const handlers: GestureResponderHandlers = {
    onStartShouldSetResponder: () => !running && !paused,
    onResponderGrant: (e) => {
      hold(true);
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    },
    onResponderMove: (e) => {
      finger.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      const d = delta(e);
      if (Math.hypot(d.x, d.y) < 7) return;
      if (!drag) setDragging(friend.id);
      turn(heading(d.x, d.y));
      pos.setValue({ x: d.x / zoom.current, y: d.y / zoom.current });
    },
    onResponderTerminationRequest: () => true,
    onResponderTerminate: end,
    onResponderRelease: (e) => {
      const d = delta(e);
      end();
      if (running) return;
      if (Math.hypot(d.x, d.y) < 8) {
        onTap();
        return;
      }
      const px = roam.agent.point.x + d.x / zoom.current / width,
        py = roam.agent.point.y + d.y / zoom.current / height;
      onDrop({ x: px, y: py }, { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
    },
  };
  return (
    <Animated.View
      {...handlers}
      accessible
      accessibilityRole="button"
      accessibilityState={{ disabled: running }}
      accessibilityLabel={
        friend.name + ', ' + friend.identity + (running ? ', resting in ' + seconds + ' seconds' : '')
      }
      onAccessibilityTap={() => {
        if (!running) onTap();
      }}
      style={{
        position: 'absolute',
        zIndex: drag ? 50 : running ? 1 : centered ? 20 : chat ? 18 : Math.round(point.y * 10),
        left: x - hitSize / 2,
        top: y - size - 44,
        opacity: quiet ? spawn : 1,
        width: hitSize,
        height: size + 56,
        alignItems: 'center',
        transform: [
          ...pos.getTranslateTransform(),
          ...(!running ? roam.offset.getTranslateTransform() : []),
          { translateY: spawn.interpolate({ inputRange: [0, 1], outputRange: [quiet ? 0 : 62, 0] }) },
          { scale: quiet ? 1 : spawn },
        ],
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: drag && !still ? 19 : 9,
          width: size * 0.62,
          height: 8,
          borderRadius: 50,
          backgroundColor: '#36352640',
        }}
      />
      {!still && !quiet && !running && roam.puff > 0 && (
        <View pointerEvents="none" style={{ position: 'absolute', left: hitSize / 2 - 13, bottom: 14 }}>
          <Flourish key={roam.puff} kind="dust" />
        </View>
      )}
      {!still && !quiet && chat && (
        <View pointerEvents="none" style={{ position: 'absolute', left: hitSize / 2, top: 19, zIndex: 2 }}>
          <Flourish kind="spark" />
        </View>
      )}
      <Animated.View
        pointerEvents="none"
        style={{
          transform: [
            { translateX: shift },
            { translateY: drag ? -13 : bob },
            { scale: running || drag ? 1 : 0.88 },
          ],
          zIndex: 1,
          alignItems: 'center',
        }}
      >
        {running ? (
          <Text style={[ui.name, { backgroundColor: '#FFF1CA', borderRadius: 10, padding: 5 }]}>
            💨 {seconds}s
          </Text>
        ) : drag ? (
          <Speech text={protest(friend.id, pickup)} width={148} />
        ) : chat?.includes(' ') ? (
          <Speech text={chat} width={114} />
        ) : chat ? (
          <Text style={{ fontSize: 21 }}>{chat}</Text>
        ) : resting && quiet ? (
          <Text style={{ fontSize: 19 }}>💤</Text>
        ) : showBadges && !friend.empty && separateHead ? (
          <BadgeMarker marker={friend.marker} />
        ) : showBadges && !friend.empty ? (
          <Badge mark={friend.badge} marker={friend.marker} />
        ) : null}
        {!chat && !drag && !(resting && quiet) && ((showBadges && !friend.empty && !separateHead) || running) && (
          <View
            style={{
              width: 8,
              height: 8,
              backgroundColor: ink,
              transform: [{ rotate: '45deg' }],
              marginTop: -5,
              zIndex: -1,
            }}
          />
        )}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 12,
          transform: [
            { translateY: pull.interpolate({ inputRange: [0, 1], outputRange: [0, -15] }) },
            { translateX: kick.interpolate({ inputRange: [-1, 1], outputRange: [-3, 3] }) },
            {
              rotate: pull.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', direction === 'east' ? '14deg' : '-14deg'],
              }),
            },
            { rotateZ: kick.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) },
            { scale: pull.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
          ],
        }}
      >
        <Sprite
          size={size}
          friend={friend}
          {...pose}
        />
      </Animated.View>
    </Animated.View>
  );
}
