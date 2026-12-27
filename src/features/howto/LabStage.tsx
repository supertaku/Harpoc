import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { words } from '../../copy';
import { Still } from '../pocket/kit';
import { useCrowd } from '../pocket/labCrowd';
import { doorGap, labDoors } from '../pocket/labDoors';
import { doorBox, ExitDoor } from '../pocket/ExitDoor';
import { LabPicture, type Waiting } from '../pocket/LabPicture';
import { keepPlan, type LabPlan } from '../pocket/labPlan';
import { Arrow, Dangling, DoorSign, Tag } from '../pocket/LabWorld';
import { lab, labExit, labPlace, pipSpot } from '../pocket/maps/lab';
import { labTheme, members, wardrobe } from '../pocket/model';
import { Pip } from '../pocket/Speech';
import type { PretendSession } from './pretend';
import type { World } from './world';

/** Where the lesson's finger is. Whoever is carried hangs from it. */
export const Finger = createContext<{ x: SharedValue<number>; y: SharedValue<number> } | undefined>(undefined);

/** Pip's lab in miniature. A lesson taps the people and the doors, and carries somebody from one to the other. */
export function LabStage({ world, session, set, width, height, busy }: {
  world: World; session: PretendSession; set: (next: Partial<World>) => void; width: number; height: number; busy: boolean;
}) {
  const still = useContext(Still);
  const unit = width / lab.width, size = 32 * unit, tall = lab.height * unit;
  const all = session.friends, rooms = session.rooms;
  const doors = useMemo(() => labDoors(rooms, all), [rooms, all]);
  const who = session.person(world.who), room = rooms.findIndex(({ theme }) => theme === labTheme);
  // Nobody changes spots when somebody leaves.
  const kept = useRef<LabPlan>(undefined);
  const waiting = useMemo(() => {
    const list = members(all, room).filter(({ empty }) => !empty), plan = kept.current = keepPlan(list, kept.current);
    return list.flatMap((friend): Waiting[] => {
      const stand = plan.get(friend.id);
      return stand ? [{ stand, friend: world.dressed && friend.id === who ? { ...friend, sprite: wardrobe + 123 } : friend }] : [];
    });
  }, [all, room, who, world.dressed]);
  const held = world.held ? waiting.find(({ friend }) => friend.id === who) : undefined;
  const people = useMemo(() => waiting.filter((one) => one !== held), [waiting, held]);
  const sheets = useCrowd(waiting.map(({ friend }) => friend));
  const picked = world.dressed && !held ? people.find(({ friend }) => friend.id === who) : undefined;
  const top = 34, low = Math.min(0, height - tall - 14);
  const shift = useSharedValue(top);
  useEffect(() => { shift.set(withTiming(world.low ? low : top, { duration: still ? 0 : 700 })); }, [world.low, low, shift, still]);
  const rolled = useAnimatedStyle(() => ({ transform: [{ translateY: shift.value }] }));
  const send = (to?: number) => {
    if (!held || to === undefined || !Array.isArray(session.send(held.friend.id, to))) return;
    set({ held: false, dressed: false, toast: words.movedTo(held.friend.name, rooms[to]!.name) });
  };
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 0, isolation: 'isolate', backgroundColor: '#4A3540', overflow: 'hidden' }]}>
      <Animated.View style={[{ width, height: tall }, rolled]}>
        <LabPicture place={labPlace(doors.length)} width={width} height={tall} unit={unit} doors={doors} over={undefined} people={people} sheets={sheets}
          picked={picked?.friend.id} live={!still && !busy} calm />
        {doors.map((door, i) => (
          <View key={i} style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <DoorSign door={door} unit={unit} room={doorGap(doors)} far={false} go={none} />
            <Pressable accessibilityLabel={`${door.name} door`} onPress={() => send(door.room)}
              style={{ position: 'absolute', left: (door.x - 20) * unit, top: (door.y - 46) * unit, width: 40 * unit, height: 46 * unit }} />
          </View>
        ))}
        <View style={doorBox(labExit, unit)}><ExitDoor open={!!world.low} unit={unit} /></View>
        <View style={{ position: 'absolute', left: pipSpot[0] * unit - size / 2, top: pipSpot[1] * unit - size }}><Pip size={size} hold={still || busy} /></View>
        {people.map(({ friend, stand: { spot } }) => (
          <View key={friend.id} style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <Tag friend={friend} x={spot.x * unit} y={spot.y * unit} size={size} shown seconds={0} tap={none} faint={false} />
            <Pressable accessibilityLabel={`${friend.name}, ${friend.identity}`} onPress={() => set({ at: 'detail', who: friend.id })}
              style={{ position: 'absolute', left: spot.x * unit - size / 2, top: spot.y * unit - size, width: size, height: size }} />
          </View>
        ))}
        {picked && <Arrow x={picked.stand.spot.x * unit} y={(picked.stand.spot.y - 51) * unit} />}
      </Animated.View>
      {held && <Carried waiting={held} size={size} />}
    </View>
  );
}
const none = () => undefined;

function Carried({ waiting: { friend, stand: { spot } }, size }: { waiting: Waiting; size: number }) {
  const still = useContext(Still);
  const finger = useContext(Finger);
  const x = finger?.x, y = finger?.y, at = { x: (spot.x / 32) * size, y: (spot.y / 32) * size };
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (x ? x.value : at.x) - size / 2 }, { translateY: (y ? y.value : at.y) - size * 0.6 }] }));
  return <Animated.View style={[{ position: 'absolute', width: size, height: size }, style]}><Dangling friend={friend} size={size} live={!still} /></Animated.View>;
}
