import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Text, View, StyleSheet, useWindowDimensions } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { Friend } from './model';
import { Sprite } from './Art';
import { Button, Still, ui, cream, ink, mint } from './kit';
import { GamePress as Pressable } from './Sakuga';
import type { Vector2 } from '../../contracts/world';

const danger = '#FFB7AD';

function exitBounds(width: number, height: number) {
  return { left: width - 100, top: height * 0.56 - 42, width: 88, height: 84 };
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
      <TownIcon name="outside" size={28} color={ink} />
      <Text style={[ui.name, { fontSize: 14 }]}>Exit</Text>
      <Text style={[ui.sub, { fontSize: 11 }]}>Drop to delete</Text>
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
      <Text style={ui.sub}>Choose who should leave {room}. Exiting deletes each selected character and their saved login or note, if any.</Text>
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
              <Text style={ui.sub}>{friend.empty ? 'Empty character' : friend.note ? 'Private note' : friend.identity}</Text>
            </View>
            <View style={[ui.center, { width: 27, height: 27, borderRadius: 6, borderWidth: 2, borderColor: ink,
              backgroundColor: checked ? mint : '#FFF' }]}>
              {checked && <TownIcon name="done" size={19} color={ink} />}
            </View>
          </Pressable>
        );
      })}
      <Button label="Exit selected" disabled={!selected.length} tint={danger} onPress={() => confirm(selected)}>
        <Text style={ui.name}>Exit selected ({selected.length})</Text>
      </Button>
      <Button label="Exit all" disabled={!friends.length} tint={danger} onPress={() => confirm(friends.map((f) => f.id))}>
        <Text style={ui.name}>Exit all ({friends.length})</Text>
      </Button>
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
  const assigned = friends.filter((f) => !f.empty).length;
  const label = friends.length === 1 ? '1 character' : `${friends.length} characters`;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={cancel}>
      <View style={[ui.center, { flex: 1, backgroundColor: '#3827359A', padding: 22 }]}>
        <View accessibilityViewIsModal style={[ui.panel, { width: '100%', maxWidth: 450, backgroundColor: '#FFF5E4' }]}>
          <View style={[ui.center, { width: 59, height: 59, backgroundColor: danger, alignSelf: 'center', borderRadius: 30, borderColor: ink, borderWidth: 2 }]}>
            <TownIcon name="outside" size={32} color={ink} />
          </View>
          <Text accessibilityRole="header" style={[ui.title, { textAlign: 'center' }]}>{all ? 'Exit all?' : 'Say goodbye?'}</Text>
          <Text style={[ui.name, { textAlign: 'center' }]}>
            {friends.length === 1 ? `Send ${friends[0]!.name} out of ${room}?` : `Send ${label} out of ${room}?`}
          </Text>
          <View style={{ backgroundColor: '#FFDAD0', borderRadius: 12, padding: 14, gap: 5 }}>
            <Text style={[ui.name, { color: '#8E342D' }]}>Permanent deletion</Text>
            <Text style={ui.sub}>
              {assigned ? `This deletes ${assigned} saved ${assigned === 1 ? 'login or note' : 'logins or notes'} along with the characters.` : 'These empty characters will be permanently removed.'}
              {' This cannot be undone.'}
            </Text>
            <Text style={ui.sub}>Only characters in {room} will leave.</Text>
          </View>
          <Button label="Cancel exit" tint={mint} onPress={cancel}><Text style={ui.name}>Keep them here</Text></Button>
          <Button label={`Permanently delete ${label}`} tint={danger} onPress={confirm}>
            <Text style={ui.name}>{all ? 'Delete all and exit' : 'Delete and exit'}</Text>
          </Button>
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
            <Text style={[ui.sub, { color: cream }]}>EXIT</Text>
          </View>
        </View>
        <Text style={[ui.sub, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
          {Math.min(start, friends.length)} of {friends.length} through the exit
        </Text>
        <Button label="Cancel departure" onPress={cancel}><Text style={ui.name}>Cancel</Text></Button>
      </View>
    </View>
  );
}
