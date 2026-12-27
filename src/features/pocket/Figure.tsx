import type { Direction } from '../../contracts/world';
import { Animated, Text, View } from 'react-native';
import { useGesture } from './beats';
import { Bite } from './Bite';
import { feelings, type Feeling, type Look } from './duets';
import type { Gesture } from './gestures';
import { useHeld } from './held';
import { useTicks } from './hooks';
import type { Pose } from './maps/board';
import type { Friend } from './model';
import { Emote } from './Speech';
import { Sprite } from './Sprite';
import type { Step } from './steps';

// Little pictures over a head. Never words, and never anything about a login.
export function Mood({ feeling }: { feeling: Feeling }) {
  const cell = feelings[feeling as keyof typeof feelings];
  return cell === undefined ? <Text allowFontScaling={false} style={{ fontSize: 19 }}>{feeling}</Text> : <Emote index={cell} size={26} />;
}

const around: Direction[] = ['south', 'west', 'north', 'east'];
const paces: Partial<Record<Look, number>> = { walk: 95, phone: 240, read: 240, sit: 330, seat: 330, sleep: 520 };
export type Acting = {
  look: Look; face: Direction; tuck: number; pace: number;
  move?: Gesture; swap?: 'spin' | 'rush'; food?: string; carry?: string;
};
const standing: Pose = { look: 'stand', face: 'south' };

/** What a body does during a step. At their own spot people keep its pose, and anywhere else they stand. */
export function acting(step: Omit<Step, 'ms'> | undefined, spot: Pose = standing, away = true): Acting {
  const pose = away ? standing : spot, look = step?.look ?? pose.look;
  return {
    look, face: step?.face ?? pose.face, tuck: step?.tuck ?? (look === 'walk' ? 0 : pose.tuck ?? 0),
    pace: step?.spin ? 110 : paces[look] ?? 690, move: step?.move ?? (step?.look ? undefined : pose.move),
    swap: step?.spin ? 'spin' : undefined, food: step?.food, carry: step?.carry,
  };
}

// Only this small part follows the clock, so the rest of a character is left alone between pictures.
function Body({ friend, size, act, active }: { friend: Pick<Friend, 'sprite' | 'look' | 'head'>; size: number; act: Acting; active: boolean }) {
  const frame = useTicks(act.pace, active);
  const direction = act.swap === 'rush' ? (frame % 8 < 4 ? 'east' : 'west') : act.swap ? around[frame % 4]! : act.face;
  // Under an open panel everyone freezes mid-step.
  const now = useHeld({ direction, walking: act.look === 'walk', look: act.look, tuck: act.tuck, frame }, !active);
  return <Sprite size={size} friend={friend} {...now} />;
}
function Meal({ active, ...props }: { food: string; size: number; west: boolean; active: boolean }) {
  return <Bite {...props} tick={useTicks(115, active)} />;
}

/** One person, playing a step. `turn` starts a movement again, even when it is the same one. */
export function Figure({ friend, size, act, turn, active }: {
  friend: Pick<Friend, 'sprite' | 'look' | 'head'>; size: number; act: Acting; turn: unknown; active: boolean;
}) {
  const gesture = useGesture(act.move, turn, size, active);
  const side = act.face === 'west' ? -1 : act.face === 'east' ? 1 : 0;
  // In both hands: behind them when they walk away from us.
  const hands = act.carry && (
    <Text allowFontScaling={false} style={{ position: 'absolute', width: size, textAlign: 'center', left: side * size * 0.18, top: size * 0.55, fontSize: size * 0.29, lineHeight: size * 0.36 }}>{act.carry}</Text>
  );
  return (
    <Animated.View style={{ width: size, height: size, transformOrigin: 'bottom', transform: gesture }}>
      {act.face === 'north' && hands}
      <Body friend={friend} size={size} act={act} active={active} />
      {act.food && <Meal food={act.food} size={size} west={act.face === 'west'} active={active} />}
      {act.face !== 'north' && hands}
    </Animated.View>
  );
}

export const Shadow = ({ size, lift = 0 }: { size: number; lift?: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute', bottom: -3 + lift, alignSelf: 'center', width: size * 0.54, height: 8, borderRadius: 50, backgroundColor: '#36352640' }} />
);
