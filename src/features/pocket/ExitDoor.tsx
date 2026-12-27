import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Atlas, FilterMode, Skia, useImage, type SkImage } from '@shopify/react-native-skia';
import { textureSourceFor } from '../../assets/textureSources';
import type { Vector2 } from '../../contracts/world';
import { ENVIRONMENT_ANIMATIONS } from '../../engine/animation/environmentAnimations';
import { Canvas } from '../../ui/Canvas';
import { play } from './audio';
import { acting, Figure, Shadow } from './Figure';
import { walk } from './maps/direct';
import { board } from './maps/board';
import { long } from './maps/ways';
import type { Friend } from './model';
import { doorway, doorwayPixels, paint, picture } from './pixelArt';
import { Agent, Player, type Playing } from './player';
import { Still } from './Sakuga';
import type { Point } from './strips';

const leaf = ENVIRONMENT_ANIMATIONS['environment.exitdoor']!;
let frame: SkImage | null | undefined;
const doorFrame = () => (frame ??= picture(doorway.width, doorway.height, paint(doorway.width, doorway.height, 1, doorwayPixels)));

/** The way out of every place. It swings open while somebody is held over it, or walks through. `unit` is one picture pixel. */
export const ExitDoor = memo(function ExitDoor({ open, unit }: { open: boolean; unit: number }) {
  const still = useContext(Still);
  const sheet = useImage(textureSourceFor('limezu', leaf.assetId) ?? null);
  const last = leaf.frames.length - 1;
  const [at, turn] = useState(open ? last : 0);
  useEffect(() => {
    const goal = open ? last : 0;
    if (still) return turn(goal);
    const timer = setInterval(() => turn((old) => {
      if (old === goal) { clearInterval(timer); return old; }
      return old + Math.sign(goal - old);
    }), 55);
    return () => clearInterval(timer);
  }, [open, still, last]);
  const back = useMemo(doorFrame, []);
  const cell = leaf.frames[at]!;
  return (
    <Canvas style={{ width: doorway.width * unit, height: (doorway.height + 6) * unit }}>
      {back && <Atlas image={back} sprites={[Skia.XYWHRect(0, 0, doorway.width, doorway.height)]} transforms={[Skia.RSXform(unit, 0, 0, 6 * unit)]} sampling={{ filter: FilterMode.Nearest }} />}
      {sheet && <Atlas image={sheet} sprites={[Skia.XYWHRect(cell.x, cell.y, cell.width, cell.height)]} transforms={[Skia.RSXform(unit, 0, 4 * unit, 0)]} sampling={{ filter: FilterMode.Nearest }} />}
    </Canvas>
  );
});
/** Where the door goes: its feet at this point, in points of the screen. */
export const doorBox = ([x, y]: Point, unit: number) =>
  ({ position: 'absolute' as const, left: (x - doorway.width / 2) * unit, top: (y - doorway.height - 6) * unit, width: doorway.width * unit, height: (doorway.height + 6) * unit });

/** Everybody is out after this long, however far the door is. */
const mostMs = 3400;
/** Somebody who goes for good: along `way` to the door, and out into the day. `scale` is how big a picture pixel is there. */
export const Leaver = memo(function Leaver({ friend, way, delay, size, width, height, scale = 1, paused, waiting = false, near, done }: {
  friend: Pick<Friend, 'id' | 'sprite' | 'look' | 'head'>; way: readonly Point[]; delay: number; size: number; width: number; height: number; scale?: number; paused: boolean;
  /** Stands where the way starts until this is over. */
  waiting?: boolean;
  /** They are about to go through, so the door opens. */
  near: (id: number) => void; done: (id: number) => void;
}) {
  // The board and the lab are both told in percent, so the way is too.
  const points = way.map(([x, y]): Point => [x * scale, y * scale]), [first] = points;
  const start: Vector2 = { x: first![0] / board.width, y: first![1] / board.height };
  const [playing, show] = useState<Playing>({ turn: 0, depth: start.y * 100 });
  const [offset] = useState(() => new Animated.ValueXY());
  const [seen] = useState(() => new Animated.Value(1));
  const [player] = useState(() => new Player(new Agent(start), offset, show));
  const latest = useRef({ near, done });
  latest.current = { near, done };
  useEffect(() => player.fit(start, width, height), [player, width, height]);
  useEffect(() => { if (paused) player.hold(); else player.release(); }, [player, paused]);
  useEffect(() => {
    if (waiting) return;
    const pace = Math.max(62, (long(points) / mostMs) * 1000), steps = walk(points, pace), out = steps.at(-1)!;
    player.play([{ ms: 260 + delay, look: 'stand', face: 'south', move: 'hops', feeling: '👋' }, ...steps.slice(0, -1)], () => {
      latest.current.near(friend.id);
      player.play([{ ms: 200, look: 'stand', face: 'north' }, out, { ms: 260, look: 'walk', face: 'north' }], () => latest.current.done(friend.id));
      // They get smaller and fade while they go through.
      Animated.timing(seen, { toValue: 0, duration: 420, delay: 160 + out.ms * 0.5, easing: Easing.in(Easing.quad), useNativeDriver: true, isInteraction: false }).start();
      play('back');
    });
    return () => player.halt();
    // One walk, from where they stood.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, waiting]);
  const { step, turn, depth } = playing, act = acting(step);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: start.x * width - size / 2, top: start.y * height - size, width: size, height: size, zIndex: Math.round(depth * 10) + 2,
      opacity: seen, transformOrigin: 'bottom', transform: [...offset.getTranslateTransform(), { scale: seen.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }) }] }}>
      <Shadow size={size} />
      <View style={{ position: 'absolute' }}><Figure friend={friend} size={size} act={act} turn={turn} active={!paused || waiting} /></View>
    </Animated.View>
  );
});

/**
 * Whoever is on the way out: first the one who was dropped at the door and waits there while Pip asks, then everybody who goes.
 * They are not at their spot meanwhile. `stand` puts somebody at the door.
 */
export function useLeaving(friends: readonly Friend[], leaving: readonly Friend[], asking: boolean) {
  const [waiting, stand] = useState<number>();
  const going = leaving.some(({ id }) => id === waiting);
  useEffect(() => {
    if (waiting !== undefined && !asking && !going) stand(undefined);
  }, [waiting, asking, going]);
  const first = going || waiting === undefined ? undefined : friends.find(({ id }) => id === waiting);
  const out = first ? [first, ...leaving] : leaving;
  return { out, away: new Set(out.map(({ id }) => id)), waiting, asked: !!first, stand };
}
