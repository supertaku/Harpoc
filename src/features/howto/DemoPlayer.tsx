import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Path } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Button, Still, honey, ink, mint, ui } from '../pocket/kit';
import { PipSays } from '../pocket/PipSays';
import { useQuiet } from '../pocket/QuietHours';
import { Finger } from './LabStage';
import { measure, Probe } from './probe';
import { find, pause, perform, type Cast } from './perform';
import { Stage, stageHeight, stageWidth, type Stagehand } from './stage';
import type { Demo, Step } from './world';

const hand = 'M20 44C13 39 8 33 5 28C3 24 8 21 11 25L15 29V7C15 1 23 1 23 7V21C24 18 30 18 30 22C32 19 37 20 37 24C39 22 43 23 43 27V35C43 41 40 45 37 48H22Z';
const target = ({ tap, type }: Step) => tap ?? type?.[0];
const reading = (text?: string) => (text ? 500 + text.length * 42 : 260);

/**
 * Plays a lesson like a video: Pip talks, a finger taps, and Harpoc's own panels answer with made-up logins.
 * It makes its own pretend logins and takes none from outside.
 */
export function DemoPlayer({ demo, bare, width }: {
  demo: Demo;
  /** Only the picture, over and over. For the welcome. */
  bare?: boolean;
  width: number;
}) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const { steps } = demo;
  // `take` starts the little phone afresh and plays quickly up to step `from`.
  const [{ take, from }, restart] = useState({ take: 0, from: 0 });
  const [at, move] = useState(0);
  const [playing, play] = useState(true);
  const [done, finish] = useState(false);
  const [ready, prepare] = useState(false);
  const probe = useRef<Probe>(null);
  const stagehand = useRef<Stagehand>(null);
  const frame = useRef<React.ComponentRef<typeof View>>(null);
  const going = useRef(true);
  const nudges = useRef(0);
  going.current = playing && !still;
  const scale = width / stageWidth;

  const x = useSharedValue(stageWidth * 0.8), y = useSharedValue(stageHeight * 0.75);
  const seen = useSharedValue(0), press = useSharedValue(0), ring = useSharedValue(1);
  const finger = useMemo(() => ({ x, y }), [x, y]);
  const pointing = useAnimatedStyle(() => ({
    opacity: seen.value, transform: [{ translateX: x.value - 19 }, { translateY: y.value - 2 }, { scale: 1 - press.value * 0.16 }],
  }));
  const ripple = useAnimatedStyle(() => ({
    opacity: 1 - ring.value, transform: [{ translateX: x.value - 27 }, { translateY: y.value - 27 }, { scale: 0.35 + ring.value * 0.8 }],
  }));

  useEffect(() => {
    let live = true;
    const cast = (): Cast => ({ probe: probe.current, hand: stagehand.current });
    // Time only passes while playing.
    const wait = async (ms: number) => {
      if (still) return pause(60);
      for (let left = ms; live && left > 0;) {
        await pause(Math.min(left, 80));
        if (going.current) left -= 80;
      }
    };
    async function aim(name: string, typing: boolean) {
      const goal = await find(cast(), name, typing);
      let spot = await goal?.measure();
      const box = await measure(frame.current);
      if (!live || !goal || !spot || !box) return seen.set(0);
      const middle = () => (spot!.y + spot!.height / 2 - box.y) / scale;
      if (middle() < 110 || middle() > stageHeight - 50) {
        stagehand.current?.roll(middle() - stageHeight * 0.6, !still);
        await pause(still ? 60 : 380);
        spot = await goal.measure() ?? spot;
      }
      const to = { x: (spot.x + spot.width / 2 - box.x) / scale, y: Math.min(stageHeight - 24, Math.max(14, middle())) };
      const duration = still ? 0 : quiet ? 620 : 430;
      seen.set(withTiming(1, { duration: still ? 0 : 160 }));
      x.set(withTiming(to.x, { duration }));
      y.set(withTiming(to.y, { duration }));
      await wait(duration + 90);
    }
    async function show() {
      for (const step of steps.slice(0, from)) {
        await perform(step, cast(), { quiet });
        await pause(30);
      }
      if (!live) return;
      prepare(true);
      for (let i = from; i < steps.length; i++) {
        const step = steps[i]!, name = target(step);
        if (!live) return;
        move(i);
        await pause(still ? 60 : 200);
        if (name) await aim(name, !step.tap);
        else seen.set(withTiming(0, { duration: still ? 0 : 160 }));
        if (still) {
          if (bare) return;
          for (const seenSoFar = nudges.current; live && nudges.current === seenSoFar;) await pause(60);
        } else await wait(bare ? 120 : reading(step.say));
        if (!live) return;
        if (step.tap && !still) {
          press.set(withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 160 })));
          if (!quiet) {
            ring.set(0);
            ring.set(withTiming(1, { duration: 420 }));
          }
          await wait(130);
        }
        await perform(step, cast(), { quiet, slow: !still });
        await wait(step.wait ?? 650);
      }
      if (!live) return;
      seen.set(withTiming(0, { duration: 200 }));
      if (bare) restart((old) => ({ take: old.take + 1, from: 0 }));
      else finish(true);
    }
    void show();
    return () => { live = false; };
  }, [take, from, steps, still, quiet, bare, scale, x, y, seen, press, ring]);

  function jump(to: number) {
    prepare(false);
    finish(false);
    move(to);
    play(true);
    seen.set(0);
    restart((old) => ({ take: old.take + 1, from: to }));
  }
  // A step without words belongs to the one before it.
  const starts = steps.flatMap((step, i) => (step.say || !i ? [i] : []));
  const say = steps.slice(0, at + 1).findLast((step) => step.say)?.say;
  const previous = done ? starts.at(-1) : starts.findLast((i) => i < (starts.findLast((n) => n <= at) ?? 0));
  const picture = (
    <View
      ref={frame}
      collapsable={false}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{ width, height: stageHeight * scale, overflow: 'hidden', borderRadius: 21, backgroundColor: '#A8ECDF' }}
    >
      <View style={{ width: stageWidth, height: stageHeight, transformOrigin: 'top left', transform: [{ scale }], opacity: ready || !from ? 1 : 0 }}>
        <Still.Provider value={still || !ready}>
          <Probe key={take} ref={probe}><Finger.Provider value={finger}><Stage start={demo.start} hand={stagehand} /></Finger.Provider></Probe>
        </Still.Provider>
        <Animated.View style={[{ position: 'absolute', width: 54, height: 54, borderRadius: 27, borderWidth: 5, borderColor: '#FF8F6B' }, ripple]} />
        <Animated.View style={[{ position: 'absolute', width: 48, height: 52 }, pointing]}>
          <Canvas style={{ width: 48, height: 52 }}>
            <Path path={hand} color="#FFE1C4" />
            <Path path={hand} color={ink} style="stroke" strokeWidth={2.6} strokeJoin="round" />
          </Canvas>
        </Animated.View>
      </View>
    </View>
  );
  const phone = <View style={{ alignSelf: 'center', padding: 5, borderRadius: 27, borderWidth: 2.5, borderBottomWidth: 6, borderColor: ink, backgroundColor: '#5B4338' }}>{picture}</View>;
  if (bare) return phone;
  return (
    <View style={{ gap: 9 }}>
      <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ minHeight: 76, justifyContent: 'center' }}>
        <PipSays text={done ? 'That’s all! Your turn.' : say ?? 'Watch me!'} size={56} />
      </View>
      {phone}
      <View style={[ui.row, { justifyContent: 'center', gap: 8 }]}>
        <Button icon="previous" label="Back a step" disabled={previous === undefined} onPress={() => jump(previous!)} />
        {still
          ? <Button icon="next" label="Next step" tint={mint} disabled={done} onPress={() => { nudges.current++; }} />
          : <Button label={playing && !done ? 'Pause' : 'Play'} icon={playing && !done ? undefined : 'play'} tint={mint} onPress={() => (done ? jump(0) : play(!playing))}>
            {playing && !done && <View style={{ flexDirection: 'row', gap: 5 }}>{[0, 1].map((i) => <View key={i} style={{ width: 6, height: 20, borderRadius: 2, backgroundColor: ink }} />)}</View>}
          </Button>}
        <Button icon="reset" label="Start again" onPress={() => jump(0)} />
        <Text style={ui.sub} accessible={false} importantForAccessibility="no">{`${starts.filter((i) => i <= at).length} of ${starts.length}`}</Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: '#EADCC4', overflow: 'hidden' }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: honey, width: `${done ? 100 : (at / steps.length) * 100}%` }} />
      </View>
    </View>
  );
}
