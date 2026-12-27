import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TownIcon } from '../../ui/TownIcon';
import { Drawn, type Reel } from '../../ui/sakuga/Drawn';
import { burst, during, hues, kira, lines, puff, sweep, ticks } from '../../ui/sakuga/effects';
import { Arrive } from './Arrive';
import { play } from './audio';
import { aimed, fan, hub, onFan, petal, reach, type Stop } from './fan';
import { useBack } from './hooks';
import { cream, honey, ink, ui } from './kit';
import { PipActor } from './PipActor';
import { choose, chosen } from './prefs';
import { Still } from './Sakuga';
import { Bubble } from './PipSays';

const side = 16, low = 15, wait = 45;
const middle = { right: side + hub / 2, bottom: low + hub / 2 };
// How long a finger rests on the button before the menu opens under it.
const holdFor = 170;
const rad = (angle: number) => (-angle * Math.PI) / 180;

// A crescent swings round, the three buttons shoot out of a burst, and each one lands with a little kick.
const paper = 290, cx = paper - middle.right, cy = paper - middle.bottom;
const opening = (): Reel => ({ width: paper, height: paper, frames: 21, fps: 30, draw: (g, frame) => {
  const t = frame / 30;
  const flash = during(t, 0, 0.36), swing = during(t, 0.03, 0.46);
  if (swing !== undefined) sweep(g, cx, cy, swing, { r: reach + 14, from: rad(62), to: rad(206), thick: 24, fill: hues.gold });
  if (flash !== undefined) burst(g, cx, cy, flash, { r: 66, seed: 3 });
  fan.forEach(({ angle }, i) => {
    const start = 0.04 + (i * wait) / 1000, at = onFan(angle), shot = during(t, start, 0.26), hit = during(t, start + 0.17, 0.3);
    if (shot !== undefined) lines(g, cx, cy, shot, { angle: rad(angle), long: 74, wide: 20, n: 4, seed: i * 9 + 2, color: hues.fill });
    if (hit !== undefined) ticks(g, cx + at.x, cy + at.y, hit, { angle: rad(angle), r: petal / 2 + 3, long: 13, n: 3, fan: 0.36 });
  });
  for (const [i, a] of [200, 70].entries()) {
    const smoke = during(t, 0.02, 0.6);
    const { x, y } = onFan(a, hub * 0.56);
    if (smoke !== undefined) puff(g, cx + x, cy + y, smoke, { size: 11, seed: i * 5 + 1, dx: x * 0.5, dy: y * 0.5 - 6 });
  }
} });
const popped = 210;
const picking = (): Reel => ({ width: popped, height: popped, frames: 14, fps: 30, draw: (g, frame) => {
  const t = frame / 30, c = popped / 2;
  const flash = during(t, 0, 0.38);
  if (flash !== undefined) burst(g, c, c, flash, { r: 68, seed: 5, shade: hues.mint });
  [[-62, -48], [66, -30], [-40, 60]].forEach(([x, y], i) => {
    const gleam = during(t, 0.08 + i * 0.05, 0.3);
    if (gleam !== undefined) kira(g, c + x!, c + y!, gleam, { r: 15 - i * 2 });
  });
} });

/**
 * Pip's face in the corner of the map. Tap him for three buttons and pick one, or hold him, slide to one and let go.
 * He is only there while nothing covers the map.
 */
export function Menu({ go, asking, away, bottom, lesson }: {
  go: (to: Stop) => void;
  /** Something else on screen is the one thing to do next, so this one is paler. */
  asking?: boolean;
  /** Gone while a page is open or somebody is being carried. */
  away?: boolean;
  bottom?: number;
  /** In a lesson the finger shows the way, so there is no tip. */
  lesson?: boolean;
}) {
  const still = useContext(Still);
  const safe = useSafeAreaInsets();
  const base = bottom ?? safe.bottom;
  // `closing` keeps the buttons on screen while they fly back.
  const [phase, turn] = useState<'shut' | 'open' | 'closing'>('shut');
  const [aim, setAim] = useState<number>();
  const [picked, pick] = useState<number>();
  const [tip, teach] = useState(false);
  const finger = useRef<{ x: number; y: number; held: boolean; left: boolean; aim?: number; timer?: ReturnType<typeof setTimeout> }>({ x: 0, y: 0, held: false, left: false });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const press = useSharedValue(0), spread = useSharedValue(0), gone = useSharedValue(away ? 1 : 0);
  const leanX = useSharedValue(0), leanY = useSharedValue(0);
  const open = phase === 'open';
  const later = (ms: number, what: () => void) => { timers.current.push(setTimeout(what, ms)); };
  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    clearTimeout(finger.current.timer);
  }, []);

  const unfold = useCallback((held: boolean) => {
    turn('open');
    pick(undefined);
    play('whoosh');
    teach(!held && !lesson && !chosen('slides-menu'));
    spread.value = still ? 1 : withSpring(1, { damping: 14, stiffness: 220 });
  }, [still, spread, lesson]);
  const fold = useCallback(() => {
    clearTimeout(finger.current.timer);
    finger.current.held = false;
    finger.current.aim = undefined;
    setAim(undefined);
    leanX.value = leanY.value = still ? 0 : withSpring(0, { damping: 9, stiffness: 260 });
    spread.value = still ? 0 : withTiming(0, { duration: 170 });
    turn((old) => (old === 'shut' ? old : still ? 'shut' : 'closing'));
    if (!still) later(210, () => turn((old) => (old === 'closing' ? 'shut' : old)));
  }, [still, spread, leanX, leanY]);
  const take = (i: number) => {
    if (picked !== undefined) return;
    const { to } = fan[i]!;
    if (still) {
      fold();
      return go(to);
    }
    pick(i);
    // Long enough to see which one it was, too short to wait for.
    later(130, () => { fold(); go(to); });
    later(480, () => pick(undefined));
  };
  useEffect(() => {
    gone.value = still ? (away ? 1 : 0) : away ? withTiming(1, { duration: 130 }) : withSpring(0, { damping: 13, stiffness: 240 });
    if (away) fold();
  }, [away, still, gone, fold]);
  useBack(fold, open && !away);

  function down({ nativeEvent: e }: GestureResponderEvent) {
    press.value = still ? 0 : withTiming(1, { duration: 60 });
    // The middle of the button, wherever on it the finger came down.
    const at = finger.current, inside = Number.isFinite(e.locationX + e.locationY);
    at.x = e.pageX - (inside ? e.locationX - hub / 2 : 0);
    at.y = e.pageY - (inside ? e.locationY - hub / 2 : 0);
    at.held = at.left = false;
    at.aim = undefined;
    clearTimeout(at.timer);
    if (!open) at.timer = setTimeout(hold, holdFor);
  }
  function hold() {
    if (finger.current.held) return;
    clearTimeout(finger.current.timer);
    finger.current.held = true;
    if (!still) void Haptics.selectionAsync().catch(() => {});
    if (!open) unfold(true);
  }
  function slide({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) {
    const at = finger.current, dx = pageX - at.x, dy = pageY - at.y, far = Math.hypot(dx, dy);
    if (!at.held && far > hub * 0.62) hold();
    if (!at.held) return;
    at.left ||= far > hub * 0.62;
    if (!still && far) {
      // The button leans after the finger, but never lets go of its corner.
      const pull = Math.min(13, far * 0.14) / far;
      leanX.value = dx * pull;
      leanY.value = dy * pull;
    }
    const next = aimed(dx, dy);
    if (next === at.aim) return;
    at.aim = next;
    setAim(next);
    if (next === undefined) return;
    play('tap');
    if (!still) void Haptics.selectionAsync().catch(() => {});
  }
  function up() {
    const at = finger.current;
    clearTimeout(at.timer);
    if (!at.held) return open ? fold() : unfold(false);
    at.held = false;
    leanX.value = leanY.value = still ? 0 : withSpring(0, { damping: 9, stiffness: 260 });
    if (at.aim !== undefined) {
      choose('slides-menu', true);
      take(at.aim);
    } else if (at.left) fold();
  }
  // Android took the finger away, for its own back swipe for example.
  function lost() {
    press.value = still ? 0 : withSpring(0, { damping: 9, stiffness: 420 });
    clearTimeout(finger.current.timer);
    setTimeout(() => { if (finger.current.held) fold(); }, 0);
  }

  const veil = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, spread.value)) }));
  const corner = useAnimatedStyle(() => ({ opacity: 1 - gone.value * 0.6, transform: [{ scale: Math.max(0, 1 - gone.value) }] }));
  const body = useAnimatedStyle(() => ({ transform: [
    { translateX: leanX.value }, { translateY: leanY.value + press.value * 3 }, { scaleX: 1 + press.value * 0.07 }, { scaleY: 1 - press.value * 0.1 },
  ] }));
  const flying = phase !== 'shut';
  // A new drawing every time it opens or something is picked.
  const flash = useMemo(() => (open ? opening() : undefined), [open]);
  const pop = useMemo(() => (picked === undefined ? undefined : picking()), [picked]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {flying && (
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#38273580' }, veil]} pointerEvents={open ? 'auto' : 'none'}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close the menu" style={StyleSheet.absoluteFill} onPress={fold} />
        </Animated.View>
      )}
      {!still && flash && <Drawn reel={flash} style={{ position: 'absolute', right: 0, bottom: base }} />}
      {!still && pop && picked !== undefined && (
        <Drawn reel={pop} style={{ position: 'absolute', right: middle.right - onFan(fan[picked]!.angle).x - popped / 2, bottom: base + middle.bottom - onFan(fan[picked]!.angle).y - popped / 2 }} />
      )}
      {flying && fan.map((stop, i) => (
        <Petal key={stop.to} {...stop} order={i} out={open} aimed={aim === i} dim={picked !== undefined && picked !== i} picked={picked === i}
          bottom={base} press={() => take(i)} />
      ))}
      {tip && open && (
        <Arrive pointerEvents="none" delay={620} from={10} style={{ position: 'absolute', right: side, bottom: base + middle.bottom + reach + petal / 2 + 16 }}>
          <Bubble tail="down" tailAt={0.72}><Text style={[ui.name, { fontSize: 15 }]}>Quicker: hold and slide!</Text></Bubble>
        </Arrive>
      )}
      <Animated.View pointerEvents={away ? 'none' : 'box-none'} accessibilityElementsHidden={away} importantForAccessibility={away ? 'no-hide-descendants' : 'auto'}
        style={[{ position: 'absolute', right: side, bottom: base + low }, corner]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Menu" accessibilityHint="Town, My logins and Add" accessibilityState={{ expanded: open }}
          pressRetentionOffset={900} hitSlop={6} {...{ onPressMove: slide }} onPressIn={down} onPressOut={lost} onPress={up}>
          <Animated.View pointerEvents="none" style={[styles.hub, { backgroundColor: open ? cream : asking ? '#FFF1CC' : honey }, body]}>
            <Face open={open} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Pip close up, blinking and looking about. While the menu is open he makes room for a ✕. */
function Face({ open }: { open: boolean }) {
  const still = useContext(Still);
  const x = useSharedValue(open ? 1 : 0);
  useEffect(() => { x.value = still ? (open ? 1 : 0) : withSpring(open ? 1 : 0, { damping: 13, stiffness: 240 }); }, [open, still, x]);
  const pip = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - x.value * 1.5), transform: [{ scale: Math.max(0, 1 - x.value * 0.7) }, { rotate: x.value * 70 + 'deg' }] }));
  const cross = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, x.value * 1.5 - 0.3)), transform: [{ scale: Math.max(0, 0.3 + x.value * 0.7) }, { rotate: (x.value - 1) * 110 + 'deg' }] }));
  return (
    <>
      <Animated.View style={[styles.face, pip]}><PipActor act="hum" size={hub - 5} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, ui.center, cross]}>
        {[45, -45].map((turn) => <View key={turn} style={[styles.bar, { transform: [{ rotate: turn + 'deg' }] }]} />)}
      </Animated.View>
    </>
  );
}

function Petal({ label, icon, angle, order, out, aimed, dim, picked, bottom, press }: (typeof fan)[number] & {
  order: number; out: boolean; aimed: boolean; dim: boolean; picked: boolean; bottom: number; press: () => void;
}) {
  const still = useContext(Still);
  const at = useSharedValue(still ? 1 : 0), lift = useSharedValue(0), pop = useSharedValue(0);
  useEffect(() => {
    if (still) at.value = out ? 1 : 0;
    else at.value = out ? withDelay(30 + order * wait, withSpring(1, { damping: 11, stiffness: 190, mass: 0.75 }))
      : withDelay((2 - order) * 18, withTiming(0, { duration: 140, easing: Easing.in(Easing.quad) }));
  }, [out, still, order, at]);
  useEffect(() => { lift.value = still ? (aimed ? 1 : 0) : withSpring(aimed ? 1 : 0, { damping: 10, stiffness: 320 }); }, [aimed, still, lift]);
  useEffect(() => { if (picked && !still) pop.value = withSequence(withTiming(1, { duration: 70 }), withTiming(0.6, { duration: 90 })); }, [picked, still, pop]);
  const place = useAnimatedStyle(() => {
    // They swing out along a curve, and turn upright as they land.
    const { x, y } = onFan(angle - (1 - at.value) * 62, reach * at.value + lift.value * 9);
    return {
      opacity: Math.min(1, Math.max(0, at.value * 3)),
      transform: [{ translateX: x }, { translateY: y }, { rotate: (1 - at.value) * -70 + 'deg' }, { scale: Math.max(0, 0.25 + 0.75 * at.value) * (1 + lift.value * 0.17 + pop.value * 0.22) }],
    };
  });
  const face = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.min(1, lift.value + pop.value), [0, 1], [cream, honey]) }));
  return (
    <Animated.View style={[{ position: 'absolute', right: middle.right - petal / 2, bottom: bottom + middle.bottom - petal / 2 }, place, dim && { zIndex: -1 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={press}>
        <Animated.View style={[styles.petal, face]}>
          <View style={[ui.center, { width: 32, height: 28 }]}><TownIcon name={icon} size={25} color={ink} /></View>
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={[styles.word, { fontSize: 13, maxWidth: petal - 14 }]}>{label}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hub: { width: hub, height: hub, borderRadius: hub / 2, borderWidth: 2.5, borderBottomWidth: 6, borderColor: ink, alignItems: 'center', justifyContent: 'center' },
  petal: { width: petal, height: petal, borderRadius: petal / 2, borderWidth: 2.5, borderBottomWidth: 5, borderColor: ink, alignItems: 'center', justifyContent: 'center' },
  // As round as the button's inside, so his hat and feathers never poke out.
  face: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: hub / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
  bar: { position: 'absolute', width: 28, height: 4.4, borderRadius: 3, backgroundColor: ink },
  word: { fontFamily: 'Round', fontSize: 12.5, lineHeight: 16, color: ink, includeFontPadding: false },
});
