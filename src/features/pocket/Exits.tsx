import { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { Friend } from './model';
import { Sprite } from './Sprite';
import { Wide, ui, cream, ink, mint } from './kit';
import { play } from './audio';
import { GamePress as Pressable } from './Sakuga';

export function ExitPicker({ friends, confirm }: {
  friends: Friend[];
  confirm: (ids: number[]) => void;
}) {
  const [selected, choose] = useState<number[]>([]);
  return (
    <>
      <Text style={ui.sub}>Choose who should leave. Logins and notes wait in Recently deleted for 30 days.</Text>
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
      <Wide icon="bin" look="danger" disabled={!selected.length} onPress={() => confirm(selected)}
        label={selected.length ? `Delete ${selected.length}` : 'Delete'} />
      <Wide disabled={!friends.length} label={`Delete everyone on this list (${friends.length})`}
        onPress={() => confirm(friends.map((f) => f.id))} />
    </>
  );
}

export function ExitWarning({ friends, all, cancel, confirm }: {
  friends: Friend[];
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
            {one ? `Delete ${one.name}?` : all ? `Delete all ${friends.length}?` : `Delete these ${friends.length}?`}
          </Text>
          <Text style={[ui.name, { textAlign: 'center' }]}>
            {kept
              ? `${kept === 1 ? 'The login or note waits' : `${kept} logins and notes wait`} in Recently deleted for 30 days, so you can change your mind.`
              : 'Nothing is saved with them, so they simply wave goodbye.'}
          </Text>
          <Wide label="Keep" look="main" onPress={cancel} />
          <Wide label="Delete" icon="bin" look="danger" onPress={() => { play('delete'); confirm(); }} />
        </View>
      </View>
    </Modal>
  );
}
