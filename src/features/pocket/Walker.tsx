import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent, type GestureResponderHandlers } from 'react-native';
import { type Direction, type Vector2 } from '../../contracts/world';
import { useBeats } from './beats';
import { protest } from './conversations';
import type { Beat } from './duets';
import { acting, Figure, Mood, Shadow } from './Figure';
import { Badge, BadgeMarker, hasLogo, ink, NamePlate, NewTag, Still, ui } from './kit';
import type { Place, Seat } from './maps/board';
import { heading, isNew, type Friend } from './model';
import { useFloat } from './Motion';
import { layer } from './Passing';
import type { Crowd } from './player';
import { useQuiet } from './QuietHours';
import { Flourish } from './Sakuga';
import { Speech } from './Speech';
import type { Step } from './steps';
import { useSpot, type Cue, type Meet } from './useSpot';

// Bodies are about this wide, so two friends touch without standing inside each other.
const reach = 28;
const around: Direction[] = ['south', 'west', 'north', 'east'];

export type WalkerProps = {
  friend: Friend;
  place: Place;
  seat: Seat;
  crowd: Crowd;
  width: number;
  height: number;
  size: number;
  zoom: React.RefObject<number>;
  camera: React.RefObject<Vector2>;
  // Where the left edge of the place is on the screen.
  edge: number;
  showBadges: boolean;
  // Resting after wrong answers.
  seconds: number;
  paused: boolean;
  // Counts up each time someone asks for them.
  called: number;
  chat?: string;
  // Their half of a moment shared with `peer`, or a thank-you.
  duet?: { beats: Beat[]; turn: number };
  peer?: Vector2;
  cue?: Cue;
  meet?: Meet;
  met: (id: number, turn: number) => void;
  drag: boolean;
  setDragging: (id: number | undefined) => void;
  // While they are carried, and once they are let go. In fractions of the place, and where the finger is.
  onCarry: (p: Vector2, finger: Vector2) => void;
  onDrop: (friend: Friend, p: Vector2, finger: Vector2) => void;
  onEdge: (dx: number, dy: number) => Vector2;
  onTap: (friend: Friend) => void;
  // Gets on or off the toy at their spot.
  ride: (toy: string, on: boolean) => void;
};

export const Walker = memo(function Walker({
  friend, place, seat, crowd, width, height, size, zoom, camera, edge, showBadges, seconds, paused, called, chat, duet, peer, cue, meet, met,
  drag, setDragging, onCarry, onDrop, onEdge, onTap, ride,
}: WalkerProps) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const screen = useWindowDimensions();
  const [pos] = useState(() => new Animated.ValueXY());
  const [direction, turn] = useState<Direction>('south');
  const [pickup, count] = useState(0);
  const [pull] = useState(() => new Animated.Value(0));
  const [kick] = useState(() => new Animated.Value(0));
  const [spawn] = useState(() => new Animated.Value(1));
  const [held, hold] = useState(false);
  const running = seconds > 0;
  const life = useSpot({
    id: friend.id, seat, place, crowd, width, height, quiet, called, cue, meet, met,
    paused: paused || held || drag || !!chat || !!duet, frozen: still || running,
  });
  const { agent, away } = life;
  // Whoever is called pops up a little, so the eye finds them.
  useEffect(() => {
    if (!called || still || quiet) return;
    spawn.setValue(0.4);
    const enter = Animated.spring(spawn, { toValue: 1, damping: 9, stiffness: 170, mass: 0.7, useNativeDriver: true, isInteraction: false });
    enter.start();
    return () => {
      enter.stop();
      spawn.setValue(1);
    };
  }, [called, still, quiet, spawn]);
  const { toy } = seat.pose, riding = !!toy && !away && !drag && !running && !still;
  useEffect(() => {
    if (!riding) return;
    ride(toy!, true);
    return () => ride(toy!, false);
  }, [riding, toy, ride]);

  const shared = useBeats(duet?.beats, duet?.turn);
  const beat: (Omit<Step, 'face'> & Pick<Beat, 'face'>) | undefined = drag || running || still ? undefined : shared ?? (chat ? undefined : life.step);
  const beatKey = shared ? 'd' + duet!.beats.indexOf(shared) + ':' + duet!.turn : life.turn;
  const [lean] = useState(() => new Animated.ValueXY());
  const near = shared?.near ?? 0;
  useEffect(() => {
    const dx = peer ? (peer.x - agent.point.x) * width : 0, dy = peer ? (peer.y - agent.point.y) * height : 0;
    const gap = Math.max(1, Math.hypot(dx, dy));
    // 0.4 brings two friends together. A larger step walks right past, a negative one backs away.
    const part = near > 0 ? (near / 0.4) * Math.max(0, gap - reach) / 2 / gap : near;
    const move = Animated.timing(lean, { toValue: { x: dx * part, y: dy * part }, duration: 300, useNativeDriver: true, isInteraction: false });
    move.start();
    return () => move.stop();
    // The two stand still while they share a moment, so their places are read once per step.
  }, [near, duet?.turn, lean]);
  const towards = peer && heading((peer.x - agent.point.x) * width, (peer.y - agent.point.y) * height);
  const face = beat?.face === 'them' ? towards : beat?.face === 'away' ? towards && around[(around.indexOf(towards) + 2) % 4]! : beat?.face;
  const base = acting(beat ? { ...beat, face: face ?? (shared ? 'south' : undefined) } : undefined, seat.pose, away || running || drag);
  const act = drag ? { ...base, look: 'walk' as const, face: direction, pace: 65 }
    : running ? { ...base, look: 'walk' as const, pace: 95, swap: 'rush' as const } : base;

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
    const spring = Animated.spring(pull, { toValue: drag ? 1 : 0, stiffness: 380, damping: 13, mass: 0.75, useNativeDriver: true, isInteraction: false });
    spring.start();
    if (!drag) return () => spring.stop();
    const tug = (toValue: number) =>
      Animated.timing(kick, { toValue, duration: 90 + (friend.id % 4) * 12, useNativeDriver: true, isInteraction: false });
    const loop = Animated.loop(Animated.sequence([tug(1), tug(-1)]), { iterations: -1, resetBeforeIteration: false });
    loop.start();
    return () => {
      spring.stop();
      loop.stop();
      kick.setValue(0);
    };
  }, [drag, still, paused, friend.id, kick, pull]);
  // Whoever is out of breath runs to and fro in front of their spot.
  useEffect(() => {
    if (!running || still || paused) return;
    const to = (x: number) => Animated.timing(pos, { toValue: { x, y: 0 }, duration: 420, useNativeDriver: true, isInteraction: false });
    const loop = Animated.loop(Animated.sequence([to(size * 0.3), to(-size * 0.3)]));
    loop.start();
    return () => {
      loop.stop();
      pos.setValue({ x: 0, y: 0 });
    };
  }, [running, still, paused, size, pos]);

  const finger = useRef({ x: 0, y: 0 });
  const start = useRef({ x: 0, y: 0 });
  // Where the finger was when they last turned to the way it goes.
  const turned = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!drag) return;
    const timer = setInterval(() => {
      const p = finger.current;
      const change = onEdge(p.x < 48 ? 15 : p.x > screen.width - 48 ? -15 : 0, p.y < 96 ? 18 : p.y > screen.height - 90 ? -18 : 0);
      start.current.x -= change.x;
      start.current.y -= change.y;
      pos.setValue({ x: (p.x - start.current.x) / zoom.current, y: (p.y - start.current.y) / zoom.current });
    }, 32);
    return () => clearInterval(timer);
  }, [drag, onEdge, screen.width, screen.height, pos]);
  const moved = (event: GestureResponderEvent) => {
    const x = event.nativeEvent.pageX - start.current.x, y = event.nativeEvent.pageY - start.current.y;
    return { far: Math.hypot(x, y), x, y, p: { x: agent.point.x + x / zoom.current / width, y: agent.point.y + y / zoom.current / height } };
  };
  const end = () => {
    pos.setValue({ x: 0, y: 0 });
    hold(false);
    setDragging(undefined);
    turn('south');
  };
  const handlers: GestureResponderHandlers = {
    onStartShouldSetResponder: () => !running && !paused,
    onResponderGrant: (e) => {
      hold(true);
      start.current = turned.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    },
    onResponderMove: (e) => {
      finger.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      const { far, x, y, p } = moved(e);
      if (!drag && far < 9) return;
      if (!drag) setDragging(friend.id);
      const dx = finger.current.x - turned.current.x, dy = finger.current.y - turned.current.y;
      if (Math.hypot(dx, dy) > 14) {
        turned.current = finger.current;
        // Nobody turns their back while being carried.
        turn(Math.abs(dx) > Math.abs(dy) ? heading(dx, 0) : 'south');
      }
      pos.setValue({ x: x / zoom.current, y: y / zoom.current });
      onCarry(p, finger.current);
    },
    onResponderTerminationRequest: () => !drag,
    onResponderTerminate: end,
    onResponderRelease: (e) => {
      const { far, p } = moved(e);
      end();
      if (running) return;
      if (!drag && far < 9) return onTap(friend);
      life.drop(p);
      onDrop(friend, p, { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
    },
  };

  const speech = drag ? protest(friend.id, pickup) : chat?.includes(' ') ? chat : undefined;
  const feeling = drag || running ? undefined : chat && !speech ? chat : beat?.feeling;
  const badged = showBadges && !friend.empty;
  const separateHead = !!friend.head && friend.head === friend.badge;
  // Only a plain icon needs a name. A logo says it already.
  const named = badged && !separateHead && !hasLogo(friend.badge);
  const icon = (size * 0.55) / 42;
  const bob = useFloat(!paused && !drag && !quiet && badged, 1100 + (friend.sprite % 6) * 100);
  const x = (seat.x * width) / 100, y = (seat.y * height) / 100;
  const across = drag ? finger.current.x : edge + camera.current.x + agent.point.x * width * zoom.current;
  const margin = (drag ? 79 : 62) * zoom.current;
  const shift = speech && across >= 0 && across <= screen.width
    ? (Math.max(margin, Math.min(screen.width - margin, across)) - across) / zoom.current : 0;
  const lift = useMemo(() => Animated.multiply(life.lift, size / 32), [life.lift, size]);
  const moves = [...pos.getTranslateTransform(), ...life.offset.getTranslateTransform(), ...lean.getTranslateTransform(), { translateY: lift }];
  const hit = Math.max(48, size * 0.84), head = 42 * icon + 10;
  const depth = drag ? layer.carried : Math.round(life.depth * 10);
  return (
    <>
      <Animated.View
        {...handlers}
        accessible
        accessibilityRole="button"
        accessibilityState={{ disabled: running }}
        accessibilityLabel={friend.name + (friend.identity ? ', ' + friend.identity : '') + (isNew(friend) ? ', new' : '') + (running ? ', resting in ' + seconds + ' seconds' : '')}
        onAccessibilityTap={() => { if (!running) onTap(friend); }}
        style={{ position: 'absolute', zIndex: depth, left: x - hit / 2, top: y - size - head, width: hit, height: size + head + 6, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6, transform: moves }}
      >
        {!act.tuck && !riding && <View pointerEvents="none" style={{ position: 'absolute', bottom: 6, left: 0, right: 0 }}><Shadow size={size} /></View>}
        {!still && !quiet && !running && life.puff > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', left: hit / 2, bottom: 8 }}>
            <Flourish key={life.puff} kind="dust" />
          </View>
        )}
        <Animated.View
          pointerEvents="none"
          style={{
            transformOrigin: 'bottom',
            transform: [
              { translateY: pull.interpolate({ inputRange: [0, 1], outputRange: [0, -15] }) },
              { translateX: kick.interpolate({ inputRange: [-1, 1], outputRange: [-3, 3] }) },
              { rotate: pull.interpolate({ inputRange: [0, 1], outputRange: ['0deg', direction === 'east' ? '14deg' : '-14deg'] }) },
              { rotateZ: kick.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) },
              { scale: Animated.multiply(spawn, pull.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] })) },
            ],
          }}
        >
          <Figure friend={friend} size={size} act={act} turn={beatKey} active={!still && !paused} />
        </Animated.View>
      </Animated.View>
      {/* Icons, names and feelings are above everybody, so nobody ever walks in front of a login. */}
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute', left: x - 60, top: y - size, width: 120, height: size, transform: moves,
          zIndex: drag ? layer.carried + 1 : called ? layer.called : speech ? layer.speech : layer.labels + Math.round(life.depth),
        }}
      >
        {named && !away && !drag && (
          <View style={styles.under}>
            <NamePlate name={friend.name} size={size} />
          </View>
        )}
        {!still && !quiet && beat?.spark && <View style={{ position: 'absolute', left: 60, top: size * 0.44 }}><Flourish key={beatKey} kind="spark" /></View>}
        {feeling && <View style={{ position: 'absolute', left: 60 + (badged ? 21 * icon + 1 : -13), bottom: size * 0.86 }}><Mood feeling={feeling} /></View>}
        <Animated.View style={[styles.over, { bottom: size + (speech ? 0 : 4), transform: [{ translateX: shift }, { translateY: drag ? -13 : bob }] }]}>
          {running ? <Text style={styles.breath}>💨 {seconds}s</Text>
            : speech ? <Speech text={speech} width={drag ? 148 : 114} />
              : badged ? (
                <View style={{ alignItems: 'center', transformOrigin: 'bottom', transform: [{ scale: icon }] }}>
                  {separateHead ? <BadgeMarker marker={friend.marker} /> : <Badge mark={friend.badge} marker={friend.marker} />}
                  {!separateHead && <View style={styles.tip} />}
                  {/* On the corner, or it would cover the name of whoever stands behind. */}
                  {isNew(friend) && <View style={{ position: 'absolute', top: -5, transform: [{ translateX: 17 }, { rotate: '9deg' }] }}><NewTag /></View>}
                </View>
              ) : isNew(friend) ? <NewTag /> : null}
        </Animated.View>
      </Animated.View>
    </>
  );
});

const styles = StyleSheet.create({
  under: { position: 'absolute', left: 0, right: 0, top: '100%', alignItems: 'center' },
  over: { position: 'absolute', left: -20, right: -20, alignItems: 'center' },
  breath: { ...ui.name, backgroundColor: '#FFF1CA', borderRadius: 10, padding: 5 },
  tip: { width: 9, height: 9, backgroundColor: ink, transform: [{ rotate: '45deg' }], marginTop: -5, zIndex: -1 },
});
