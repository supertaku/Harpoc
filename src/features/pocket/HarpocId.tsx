import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { runOnUI, useFrameCallback, useSharedValue, type FrameInfo } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Picture, createPicture, useFonts, useImage, type SkImage } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Arrive } from './Arrive';
import { drawCard, films, looks, paintCard } from './cardArt';
import { advance, drag, grab, hangIn, hangUp, letGo, turnOver, wake, type Swing } from './cardSwing';
import { cardWords, spoken, type CardFacts } from './cardWords';
import { Button } from './kit';
import { useDaylight } from './Lighting';
import { Still, Subtle } from './Sakuga';

/** Unpacked before the card appears, so the first swing doesn't wait for it. */
const unpacked = (image: SkImage | null) => image && (image.makeNonTextureImage() ?? image);
const blank = createPicture(() => undefined);

/**
 * The Harpoc ID: a card on a strap, to swing, throw and turn over. It only shows things. Its numbers come straight
 * from the town, and the name from Settings.
 */
export function HarpocId({ facts, paused, close }: { facts: CardFacts; paused: boolean; close: () => void }) {
  const still = useContext(Still);
  const quiet = useContext(Subtle);
  const period = useDaylight();
  const safe = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const fonts = useFonts({
    Pixel: [require('@expo-google-fonts/pixelify-sans/700Bold/PixelifySans_700Bold.ttf')],
    Round: [require('@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf')],
  });
  const logo = useImage(require('../../../assets/pocket/pip-logo.png'));
  const idleStrip = useImage(require('../../../assets/pocket/pip/idle.webp'));
  const dizzyStrip = useImage(require('../../../assets/pocket/pip/dizzy.webp'));
  const idle = useMemo(() => unpacked(idleStrip), [idleStrip]);
  const dizzy = useMemo(() => unpacked(dizzyStrip), [dizzyStrip]);

  // The number of days goes up at midnight, also while someone is looking.
  const [today, turnDay] = useState(() => new Date().toDateString());
  useEffect(() => {
    if (paused) return;
    const look = () => turnDay(new Date().toDateString());
    look();
    const timer = setInterval(look, 5000);
    return () => clearInterval(timer);
  }, [paused]);
  const { name, since, places, logins, notes } = facts;
  const words = useMemo(() => cardWords({ name, since, places, logins, notes }, new Date(today)), [name, since, places, logins, notes, today]);

  const hang = useMemo(() => hangIn(width, height, safe.top, safe.bottom), [width, height, safe.top, safe.bottom]);
  const look = looks[period];
  const art = useMemo(() => (fonts && logo ? drawCard(fonts, logo, hang, look, words) : undefined), [fonts, logo, hang, look, words]);

  const [first] = useState(() => hangUp(hang, still ? 0 : 300));
  const swing = useSharedValue<Swing>(first);
  // What Pip is doing in his photo.
  const film = useSharedValue({ dizzy: false, frame: 0, time: 0, shown: -1 });
  const picture = useSharedValue(blank);

  // Another screen size, for example after unfolding the phone, hangs it up anew.
  const hung = useRef(hang);
  useEffect(() => {
    if (hung.current === hang) return;
    hung.current = hang;
    runOnUI(() => {
      'worklet';
      const old = swing.value;
      swing.value = { ...hangUp(hang), yaw: old.goal, goal: old.goal };
    })();
  }, [hang, swing]);
  // Other words or another time of day.
  useEffect(() => {
    if (art) runOnUI(() => { 'worklet'; wake(swing.value); })();
  }, [art, still, swing]);

  const draw = useCallback(({ timeSincePreviousFrame }: FrameInfo) => {
    'worklet';
    if (!art || !idle) return;
    const seconds = Math.min(0.1, (timeSincePreviousFrame ?? 16) / 1000), s = swing.value, f = film.value;
    if (still) {
      // No swinging. It hangs still, and a few drawings later it rests.
      s.rested += seconds;
      if (s.rested > 0.5) s.awake = false;
      f.frame = 0;
      f.dizzy = s.dizzy = false;
    } else {
      advance(s, hang, seconds);
      if (s.dizzy) {
        s.dizzy = false;
        if (dizzy && !f.dizzy) { f.dizzy = true; f.time = 0; }
      }
      // Twelve drawings a second, as everywhere else, and a little slower during Quiet Hours.
      f.time += seconds * (quiet ? 8 : 12);
      if (f.time >= films[f.dizzy ? 'dizzy' : 'idle'].frames) { f.time = 0; f.dizzy = false; }
      f.frame = Math.floor(f.time);
    }
    // Pip isn't on the back, so there is nothing new to draw while that side hangs still.
    const shown = Math.cos(s.yaw) < 0 ? 200 : f.frame + (f.dizzy ? 100 : 0);
    if (!s.awake && f.shown === shown) return;
    f.shown = shown;
    picture.value = createPicture((canvas) => paintCard(canvas, s, hang, art, { idle, dizzy }, f), { width: hang.width, height: hang.height });
  }, [art, idle, dizzy, hang, still, quiet, swing, film, picture]);
  const loop = useFrameCallback(draw, !paused);
  useEffect(() => { loop.setActive(!paused); }, [loop, paused, draw]);

  // One finger holds it. Quick and in place is a tap, which turns the card over.
  const finger = useRef<{ id: number; x: number; y: number; time: number; trail: { x: number; time: number }[] } | undefined>(undefined);
  function down({ nativeEvent: { pageX: x, pageY: y, identifier, timestamp: time } }: GestureResponderEvent) {
    finger.current = { id: identifier, x, y, time, trail: [{ x, time }] };
    runOnUI(() => { 'worklet'; grab(swing.value, hang, x, y); if (still) swing.value.awake = true; })();
  }
  function move({ nativeEvent: { touches, timestamp: time } }: GestureResponderEvent) {
    const held = finger.current, at = held && touches.find(({ identifier }) => identifier === held.id);
    if (!held || !at || still) return;
    const { pageX: x, pageY: y } = at;
    held.trail.push({ x, time });
    while (held.trail.length > 2 && time - held.trail[0]!.time > 90) held.trail.shift();
    runOnUI(() => { 'worklet'; drag(swing.value, x, y); })();
  }
  function up({ nativeEvent: { pageX: x, pageY: y, timestamp: time } }: GestureResponderEvent, lost = false) {
    const held = finger.current;
    finger.current = undefined;
    if (!held) return;
    const tapped = !lost && Math.hypot(x - held.x, y - held.y) < 9 && time - held.time < 450;
    const from = held.trail[0]!, speed = lost || still ? 0 : ((x - from.x) / Math.max(16, time - from.time)) * 1000;
    runOnUI(() => {
      'worklet';
      const s = swing.value, on = s.held;
      if (!on) return;
      letGo(s, tapped ? 0 : speed);
      if (tapped) turnOver(s, on.side, still);
    })();
  }
  const flip = () => runOnUI(() => { 'worklet'; turnOver(swing.value, 1, still); })();

  const { card, gap, anchor, reach } = hang;
  return (
    // Not Reanimated's `entering`, which would keep the first size after a phone is unfolded.
    <Arrive
      from={0}
      duration={150}
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, { backgroundColor: look.page }]}
      onStartShouldSetResponder={() => true}
      onResponderGrant={down}
      onResponderMove={move}
      onResponderRelease={up}
      onResponderTerminate={(e) => up(e, true)}
    >
      <Canvas pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}><Picture picture={picture} /></Canvas>
      {/* The card is one picture, so this says what is on it. */}
      <View accessible accessibilityRole="button" accessibilityLabel={spoken(words)} accessibilityActions={[{ name: 'activate', label: 'Turn over' }]}
        onAccessibilityAction={flip} style={{ position: 'absolute', left: anchor.x - card.width / 2, top: anchor.y + reach + gap, width: card.width, height: card.height }} />
      <View style={{ position: 'absolute', top: safe.top + 10, right: 16 }}><Button icon="close" label="Close" onPress={close} /></View>
    </Arrive>
  );
}
