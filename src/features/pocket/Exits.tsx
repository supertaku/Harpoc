import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Text, View, StyleSheet, useWindowDimensions } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { Friend } from './model';
import { Sprite } from './Art';
import { Button, Still, Wide, ui, cream, ink, mint, rose } from './kit';
import { play } from './audio';
import { GamePress as Pressable } from './Sakuga';
import type { Vector2 } from '../../contracts/world';

const danger = rose;

function exitBounds(width: number, height: number) {
  // Low in the middle, clear of the edges that carry a character to the next place.
  return { left: width / 2 - 74, top: height - 300, width: 148, height: 96 };
}

export function isExitDrop(point: Vector2, width: number, height: number) {
  const bounds = exitBounds(width, height);
  return point.x >= bounds.left && point.x <= bounds.left + bounds.width &&
    point.y >= bounds.top && point.y <= bounds.top + bounds.height;
}

export function ExitDropZone() {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={[ui.center, {
      position: 'absolute', ...exitBounds(width, height), borderRadius: 18,
      backgroundColor: danger, borderColor: '#A3423C', borderWidth: 2, borderStyle: 'dashed',
    }]}>
      <TownIcon name="bin" size={30} color={ink} />
      <Text style={[ui.name, { fontSize: 15 }]}>Drop to delete</Text>
    </View>
  );
}

export function ExitPicker({ friends, room, confirm }: {
  friends: Friend[];
  room: string;
  confirm: (ids: number[]) => void;
}) {
  const [selected, choose] = useState<number[]>([]);
  return (
    <>
      <Text style={ui.sub}>Choose who should leave {room}. Logins and notes wait in Recently deleted for 30 days.</Text>
      {friends.map((friend) => {
        const checked = selected.includes(friend.id);
        return (
          <Pressable
            key={friend.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            accessibilityLabel={friend.name}
            onPress={() => choose((old) => checked ? old.filter((id) => id !== friend.id) : [...old, friend.id])}
            style={[ui.entry, { paddingHorizontal: 8, borderRadius: 10, backgroundColor: checked ? '#E3F5D9' : cream }]}
          >
            <Sprite friend={friend} size={52} />
            <View style={ui.fill}>
              <Text style={ui.name}>{friend.name}</Text>
              <Text style={ui.sub}>{friend.empty ? 'Nothing saved' : friend.note ? 'Private note' : friend.identity}</Text>
            </View>
            <View style={[ui.center, { width: 27, height: 27, borderRadius: 6, borderWidth: 2, borderColor: ink,
              backgroundColor: checked ? mint : '#FFF' }]}>
              {checked && <TownIcon name="done" size={19} color={ink} />}
            </View>
          </Pressable>
        );
      })}
      <Wide icon="bin" tint={danger} disabled={!selected.length} onPress={() => confirm(selected)}
        label={selected.length ? `Delete ${selected.length}` : 'Delete'} />
      <Wide plain disabled={!friends.length} label={`Delete everyone here (${friends.length})`}
        onPress={() => confirm(friends.map((f) => f.id))} />
    </>
  );
}

export function ExitWarning({ friends, room, all, cancel, confirm }: {
  friends: Friend[];
  room: string;
  all: boolean;
  cancel: () => void;
  confirm: () => void;
}) {
  const kept = friends.filter((f) => !f.empty).length;
  const one = friends.length === 1 ? friends[0]! : undefined;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={cancel}>
      <View style={[ui.center, { flex: 1, backgroundColor: '#3827359A', padding: 22 }]}>
        <View accessibilityViewIsModal style={[ui.panel, { width: '100%', maxWidth: 450, backgroundColor: '#FFF5E4' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            {friends.slice(0, 4).map((friend) => <Sprite key={friend.id} friend={friend} size={72} />)}
          </View>
          <Text accessibilityRole="header" style={[ui.title, { textAlign: 'center' }]}>
            {one ? `Delete ${one.name}?` : all ? `Delete everyone in ${room}?` : `Delete these ${friends.length}?`}
          </Text>
          <Text style={[ui.name, { textAlign: 'center' }]}>
            {kept
              ? `${kept === 1 ? 'The login or note waits' : `${kept} logins and notes wait`} in Recently deleted for 30 days, so you can change your mind.`
              : 'Nothing is saved with them, so they simply wave goodbye.'}
          </Text>
          <Wide label="Keep" tint={mint} onPress={cancel} />
          <Wide label="Delete" icon="bin" tint={danger} onPress={() => { play('delete'); confirm(); }} />
        </View>
      </View>
    </Modal>
  );
}

type DepartingFriend = Pick<Friend, 'id' | 'look' | 'head' | 'sprite'>;

export function DepartureLine({ friends, finish, cancel }: {
  friends: DepartingFriend[];
  finish: () => void;
  cancel: () => void;
}) {
  const still = useContext(Still);
  const { width } = useWindowDimensions();
  const stageWidth = Math.min(width - 42, 520);
  const size = 48;
  const stride = 39;
  const batchSize = Math.max(1, Math.floor((stageWidth - 76) / stride));
  const [start, advance] = useState(0);
  const [frame, tick] = useState(0);
  const [travel] = useState(() => new Animated.Value(0));
  const done = useRef(finish);
  done.current = finish;
  const line = friends.slice(start, start + batchSize);
  useEffect(() => {
    if (still || start >= friends.length) {
      done.current();
      return;
    }
    let canceled = false;
    travel.setValue(0);
    const walk = Animated.sequence([
      Animated.delay(350),
      Animated.timing(travel, {
        toValue: stageWidth + size, duration: 1500, easing: Easing.linear, useNativeDriver: true,
      }),
    ]);
    const timer = setInterval(() => tick((old) => old + 1), 95);
    walk.start(({ finished }) => {
      if (finished && !canceled) advance((old) => old + batchSize);
    });
    return () => {
      canceled = true;
      clearInterval(timer);
      walk.stop();
    };
  }, [start, stageWidth, batchSize, friends.length, still, travel]);
  return (
    <View style={[StyleSheet.absoluteFill, ui.center, { backgroundColor: '#38273566', padding: 20 }]}
      accessibilityViewIsModal>
      <View style={[ui.panel, { width: stageWidth + 16, padding: 8, gap: 14 }]}>
        <Text style={[ui.title, { textAlign: 'center', fontSize: 23 }]}>Off they go!</Text>
        <View style={{ width: stageWidth, height: 108, borderRadius: 14, backgroundColor: '#E5CE9E', overflow: 'hidden', alignSelf: 'center' }}>
          <View style={{ position: 'absolute', height: 30, left: 0, right: 0, bottom: 15, backgroundColor: '#D0AF7D' }} />
          {line.map((friend, i) => (
            <Animated.View key={friend.id} style={{ position: 'absolute', left: (line.length - i - 1) * stride, bottom: 22,
              transform: [{ translateX: travel }] }}>
              <Sprite friend={friend} size={size} direction="east" frame={frame} walking />
            </Animated.View>
          ))}
          <View style={[ui.center, { position: 'absolute', right: 0, bottom: 15, width: 55, height: 83, borderTopLeftRadius: 27,
            borderTopRightRadius: 27, borderWidth: 4, borderColor: '#765342', backgroundColor: '#503936' }]}>
            <TownIcon name="outside" color={cream} size={28} />
            <Text style={[ui.sub, { color: cream }]}>BYE!</Text>
          </View>
        </View>
        <Text style={[ui.sub, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
          {friends.length === 1 ? 'Bye for now!' : `${Math.min(start, friends.length)} of ${friends.length} waved goodbye`}
        </Text>
        <Wide label="Wait, come back!" onPress={cancel} />
      </View>
    </View>
  );
}
