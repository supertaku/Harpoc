import { memo, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { FilterMode, Image as PixelImage, MipmapMode, useImage, type SkImage } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { delivery, following, procession, rounds, stranger, type Extra } from './extras';
import { acting, Figure, Mood, Shadow } from './Figure';
import { Frames, row } from './Frames';
import { useTicks } from './hooks';
import { board, type Place } from './maps/board';
import { newLook, type Friend } from './model';
import { spotOf, type Gift } from './neighbours';
import { usePicture } from './pictures';
import { Agent, Player, type Crowd, type Playing } from './player';
import { useQuiet } from './QuietHours';
import { Flourish, Still } from './Sakuga';
import { pixelOf } from './Scene';
import { Pip } from './Speech';
import { pick, type Step } from './steps';
import { Sky, useTreat } from './Treats';

type Size = { width: number; height: number };
// People stand between 0 and 1000, by how far down the picture they are. Icons and feelings are above all of them.
export const layer = { dim: 1100, labels: 1200, things: 2300, speech: 2500, called: 3000, carried: 5000 } as const;

const trot = row(4, 32);
export const Puppy = memo(function Puppy({ size, walking, left, active }: { size: number; walking: boolean; left: boolean; active: boolean }) {
  const sheet = useImage(require('../../../assets/pocket/puppy.png'));
  const tick = useTicks(130, active && walking);
  return (
    <View style={{ width: size, height: size, transform: [{ scaleX: left ? -1 : 1 }] }}>
      <Frames image={sheet} cells={trot} at={walking ? tick % 4 : 0} scale={size / 32} />
    </View>
  );
});

/** Somebody who comes in, does what they came for, and leaves. */
const Visitor = memo(function Visitor({ extra, crowd, width, height, size, paused, hand, done }: Size & {
  extra: Extra; crowd: Crowd; size: number; paused: boolean; hand?: () => void; done: (key: number) => void;
}) {
  const { key, as, from, steps, hands } = extra;
  const start = { x: from.x / 100, y: from.y / 100 };
  const [playing, show] = useState<Playing>({ turn: 0, depth: from.y });
  const [offset] = useState(() => new Animated.ValueXY());
  const [seen] = useState(() => new Animated.Value(0));
  const [player] = useState(() => new Player(new Agent(start), offset, show));
  const [sprite] = useState(() => (typeof as === 'number' ? as : 0));
  const given = useRef(false);
  const elapsed = useRef(0);
  useEffect(() => {
    crowd.set(-key, player.agent);
    return () => { crowd.delete(-key); };
  }, [crowd, key, player]);
  useEffect(() => player.fit(start, width, height), [player, width, height]);
  useEffect(() => { if (paused) player.hold(); else player.release(); }, [player, paused]);
  useEffect(() => {
    player.play(steps, () => done(key));
    return () => player.halt();
  }, [player, steps, key, done]);
  const { step, depth, turn } = playing, walking = step?.look === 'walk';
  // Out of sight until they set off.
  const begun = useRef(false);
  if (walking) begun.current = true;
  const here = begun.current;
  useEffect(() => {
    if (!here) return;
    Animated.timing(seen, { toValue: 1, duration: 260, useNativeDriver: true, isInteraction: false }).start();
  }, [here, seen]);
  useEffect(() => {
    if (!hand || hands === undefined || paused || given.current) return;
    const since = Date.now();
    const timer = setTimeout(() => { given.current = true; hand(); }, Math.max(0, hands - elapsed.current));
    return () => {
      clearTimeout(timer);
      elapsed.current += Date.now() - since;
    };
  }, [hand, hands, paused]);
  const act = acting(step), west = act.face === 'west', move = offset.getTranslateTransform();
  const x = start.x * width, y = start.y * height, small = size * 0.62;
  return (
    <>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - size / 2, top: y - size, width: size, height: size, opacity: seen, zIndex: Math.round(depth * 10), transform: move }}>
        <Shadow size={as === 'puppy' ? small : size} />
        {as === 'pip' ? <Pip size={size} hold={paused} walking={walking} facingLeft={west} act={walking ? undefined : step?.look === 'sleep' ? 'nap' : step?.move === 'hops' ? 'cheer' : step?.feeling ? 'wave' : undefined} />
          : as === 'puppy' ? <View style={{ position: 'absolute', bottom: 0, left: (size - small) / 2 }}><Puppy size={small} walking={walking} left={west} active={!paused} /></View>
            : <Figure friend={{ sprite }} size={size} act={act} turn={turn} active={!paused} />}
      </Animated.View>
      {step?.feeling && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - 40, top: y - size - 24, width: 80, alignItems: 'center', opacity: seen, zIndex: layer.labels + Math.round(depth), transform: move }}>
          <Mood feeling={step.feeling} />
          {step.spark && <View style={{ position: 'absolute', left: 40, top: 36 }}><Flourish key={turn} kind="spark" /></View>}
        </Animated.View>
      )}
    </>
  );
});

// In Quiet Hours only Pip looks in, very slowly, and dozes off.
const doze = (steps: Step[]): Step[] => steps.map((step) => (step.look === 'walk' ? { ...step, ms: step.ms * 1.9 } : { ms: 26_000, look: 'sleep', feeling: 'sleepy' }));

/** Everyone without a spot of their own in this place, one after another. */
export const Passersby = memo(function Passersby({ place, theme, friends, crowd, width, height, size, paused, gift, hand, done }: Size & {
  place: Place; theme: number; friends: Friend[]; crowd: Crowd; size: number; paused: boolean; gift?: Gift; hand: () => void; done: () => void;
}) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const [extras, set] = useState<Extra[]>([]);
  const serial = useRef(0);
  const enter = useCallback((...list: Omit<Extra, 'key'>[]) =>
    set((old) => [...old, ...list.map((extra) => ({ ...extra, key: ++serial.current }))]), []);
  const leave = useCallback((key: number) => set((old) => old.filter((extra) => extra.key !== key)), []);
  const on = !still && !paused;
  // Nobody strolls on when the house goes quiet.
  useEffect(() => { set([]); }, [quiet, still]);
  const next = useRef(Math.floor(Math.random() * 8));
  const crowded = extras.length > 3;
  const [tries, again] = useState(0);
  useEffect(() => {
    if (!on || quiet || crowded) return;
    const [least, most] = place.rhythm.strangers;
    const timer = setTimeout(() => {
      enter({ as: newLook(), ...stranger(place, next.current++) });
      again((n) => n + 1);
    }, tries ? (least + Math.random() * (most - least)) * 1000 : 900);
    return () => clearTimeout(timer);
  }, [on, quiet, crowded, tries, place, enter]);
  const [walks, stroll] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => {
      const visit = rounds(place);
      if (quiet) enter({ as: 'pip', ...visit, steps: doze(visit.steps) });
      else enter({ as: 'pip', ...visit }, { as: 'puppy', ...following(visit) });
      stroll((n) => n + 1);
    }, walks ? 55_000 + Math.random() * 45_000 : 14_000 + Math.random() * 9000);
    return () => clearTimeout(timer);
  }, [on, quiet, walks, place, enter]);
  const treat = useTreat(theme, on && !quiet);
  useEffect(() => {
    if (treat.kind !== 'parade' && treat.kind !== 'balloons') return;
    enter(...procession(place, treat.kind, newLook));
    treat.done();
  }, [treat.kind, place, enter]);
  // Everything about one present stays with whoever brings it.
  const [parcel, bring] = useState<Extra>();
  useEffect(() => {
    const friend = gift && friends.find(({ id }) => id === gift.id);
    bring(friend && { key: ++serial.current, as: gift.pip ? 'pip' : newLook(), ...delivery(place, place.seats[spotOf(friend)]!, gift.item) });
  }, [gift]);
  if (still) return null;
  const props = { crowd, width, height, size, paused };
  return (
    <>
      {extras.map((extra) => <Visitor key={extra.key} extra={extra} {...props} done={leave} />)}
      {parcel && <Visitor key={parcel.key} extra={parcel} {...props} hand={hand} done={done} />}
      {(treat.kind === 'rainbow' || treat.kind === 'stars') && <Sky kind={treat.kind} width={width} height={height} done={treat.done} />}
    </>
  );
});

type Road = NonNullable<Place['traffic']>[number];
/** Cars, boats and buses pass now and then, and wait for whoever is on the crossing. */
export const Traffic = memo(function Traffic({ place, crowd, width, height, paused }: Size & { place: Place; crowd: Crowd; paused: boolean }) {
  const still = useContext(Still);
  if (still || !place.traffic) return null;
  return place.traffic.map((road, i) => <Lane key={i} road={road} crossing={place.crossing} crowd={crowd} width={width} height={height} paused={paused} />);
});

function Lane({ road, crossing, crowd, width, height, paused }: Size & { road: Road; crossing?: number; crowd: Crowd; paused: boolean }) {
  const { active: quiet } = useQuiet();
  const [car, drive] = useState<{ id: string; turn: number }>();
  const [again, retry] = useState(0);
  const turn = useRef(0);
  useEffect(() => {
    if (car || paused) return;
    const timer = setTimeout(() => {
      // The road is kept clear for a scene.
      if (crowd.hold.size) return retry((n) => n + 1);
      drive({ id: pick(Math.random, road.cars), turn: ++turn.current });
    }, (turn.current ? 4000 + Math.random() * 7000 : 1000 + Math.random() * 2500) * (quiet ? 3 : 1));
    return () => clearTimeout(timer);
  }, [car, again, paused, quiet, road, crowd]);
  const gone = useCallback(() => drive(undefined), []);
  return car ? <Car key={car.turn} id={car.id} road={road} crossing={crossing} crowd={crowd} width={width} height={height} paused={paused} done={gone} /> : null;
}

const speed = 58;
/** Where a car's nose has to stay, in picture pixels along the road, while somebody crosses. */
export const stopLine = (crossing: number, half: number) => crossing - 20 - half;
/** Somebody is on the crossing, or just about to step onto it. */
export const someoneCrosses = (crowd: Crowd, crossing: number, y: number) =>
  [...crowd.values()].some(({ point }) => Math.abs(point.x * board.width - crossing) < 20 && point.y * board.height > y - 46 && point.y * board.height < y + 18);

function Car({ id, road, crossing, crowd, width, height, paused, done }: Size & { id: string; road: Road; crossing?: number; crowd: Crowd; paused: boolean; done: () => void }) {
  const image = usePicture(id);
  return image ? <Rolling image={image} road={road} crossing={crossing} crowd={crowd} width={width} height={height} paused={paused} done={done} /> : null;
}
function Rolling({ image, road, crossing, crowd, width, height, paused, done }: Size & { image: SkImage; road: Road; crossing?: number; crowd: Crowd; paused: boolean; done: () => void }) {
  const { y, west = false } = road, half = image.width() / 2, from = -half - 4, to = board.width + half + 4;
  const [t] = useState(() => new Animated.Value(from));
  const at = useRef(from);
  useEffect(() => {
    if (paused) return;
    let over = false, timer: ReturnType<typeof setTimeout>, since = 0, leg = { from: at.current, to: at.current, ms: 1, easing: Easing.linear as (part: number) => number };
    const roll = (end: number, ms: number, next: () => void, easing: (part: number) => number = Easing.linear) => {
      leg = { from: at.current, to: end, ms: Math.max(1, ms), easing };
      since = Date.now();
      Animated.timing(t, { toValue: end, duration: leg.ms, easing, useNativeDriver: true, isInteraction: false }).start(({ finished }) => {
        if (!finished || over) return;
        at.current = end;
        next();
      });
    };
    const leave = () => roll(to, ((to - at.current) / speed) * 1000, done);
    const brake = 34, stop = crossing === undefined ? undefined : stopLine(west ? board.width - crossing : crossing, half);
    const wait = () => {
      if (someoneCrosses(crowd, crossing!, y)) timer = setTimeout(wait, 220);
      else roll(at.current + brake, (brake / speed) * 2000, leave, Easing.in(Easing.quad));
    };
    if (stop === undefined || at.current > stop - 1) {
      if (stop !== undefined && at.current < stop + 1) wait();
      else leave();
    } else roll(Math.max(at.current, stop - brake), (Math.max(0, stop - brake - at.current) / speed) * 1000, () => {
      if (someoneCrosses(crowd, crossing!, y)) roll(stop, ((stop - at.current) / speed) * 2000, wait, Easing.out(Easing.quad));
      else leave();
    });
    return () => {
      over = true;
      clearTimeout(timer);
      if (since) at.current = leg.from + (leg.to - leg.from) * leg.easing(Math.min(1, (Date.now() - since) / leg.ms));
      t.setValue(at.current);
    };
  }, [paused, t]);
  const pixel = pixelOf(width, height), w = Math.round(image.width() * pixel), h = Math.round(image.height() * pixel), unit = width / board.width;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -w / 2, top: (y / board.height) * height - h, width: w, height: h, zIndex: Math.round((y / board.height) * 1000),
      transform: [{ translateX: t.interpolate({ inputRange: [from, to], outputRange: west ? [width - from * unit, width - to * unit] : [from * unit, to * unit] }) }, { scaleX: west ? -1 : 1 }] }}>
      <Canvas style={StyleSheet.absoluteFill}>
        <PixelImage image={image} fit="fill" x={0} y={0} width={w} height={h} sampling={{ filter: FilterMode.Nearest, mipmap: MipmapMode.None }} />
      </Canvas>
    </Animated.View>
  );
}
