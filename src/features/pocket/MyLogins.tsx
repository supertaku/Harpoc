import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Alert } from './Ask';
import { TownIcon } from '../../ui/TownIcon';
import { keepDeletedMs, type DemoSession } from '../demo/session';
import { GamePress } from './Sakuga';
import { Badge, Button, Field, Wide, honey, mint, rose, ui } from './kit';
import { search, templates, type Friend, type Space } from './model';
import { PipSays, PipShow } from './PipSays';

export function MyLogins({ all, rooms, blocked, session, focus, choose, copy, add, select, bin, bring, checkup }: {
  all: Friend[];
  rooms: Space[];
  blocked: Record<number, number>;
  session: DemoSession;
  focus: boolean;
  // Found by searching? Then the character comes running first.
  choose: (friend: Friend, called: boolean) => void;
  copy: (friend: Friend) => void;
  add: () => void;
  select: () => void;
  bin: () => void;
  bring: () => void;
  checkup: () => void;
}) {
  const [query, find] = useState('');
  const [place, filter] = useState<number>();
  const kept = all.filter((friend) => !friend.empty);
  const list = search(kept, rooms, query)
    .filter((friend) => place === undefined || friend.space === place)
    .sort((a, b) => a.name.localeCompare(b.name));
  const used = rooms.map((room, i) => ({ ...room, i })).filter(({ i }) => kept.some((friend) => friend.space === i));
  const gone = session.deleted.length;
  if (!kept.length)
    return (
      <>
        <PipShow act="letter" then="think" text="It’s quiet in here! Add a login and someone will move in to look after it." />
        <Wide label="Add my first login" icon="add" tint={honey} onPress={add} />
        {session.persistent && <Wide label="Bring passwords in" icon="inside" onPress={bring} />}
        {gone > 0 && <Wide plain icon="bin" label={`Recently deleted (${gone})`} onPress={bin} />}
      </>
    );
  return (
    <>
      <Field placeholder="Search name, email or place" value={query} onChangeText={find} autoFocus={focus} spellCheck={false} />
      {used.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 7, paddingBottom: 3 }}>
          {[undefined, ...used].map((room) => (
            <GamePress key={room?.i ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: place === room?.i }}
              onPress={() => filter(room?.i)}
              style={[ui.button, { paddingHorizontal: 13, minHeight: 48, backgroundColor: place === room?.i ? honey : '#FFFDF4' }]}>
              <Text style={ui.sub}>{room ? `${templates[room.theme]!.mark} ${room.name}` : 'Everywhere'}</Text>
            </GamePress>
          ))}
        </ScrollView>
      )}
      {!list.length && (
        <PipShow act="find" text="Hmm, I can’t find that one. Try a shorter word." />
      )}
      <View>
        {list.map((friend) => (
          <View key={friend.id} style={[ui.entry, { gap: 6 }]}>
            <GamePress accessibilityRole="button" accessibilityLabel={`${friend.name}, ${friend.identity}`}
              disabled={!!blocked[friend.id]} onPress={() => choose(friend, !!query.trim())} style={[ui.row, ui.fill, { minHeight: 52 }]}>
              <Badge mark={friend.badge} marker={friend.marker} />
              <View style={ui.fill}>
                <Text style={ui.name} numberOfLines={1}>{friend.name}</Text>
                <Text style={ui.sub} numberOfLines={1}>{friend.identity}</Text>
              </View>
            </GamePress>
            {blocked[friend.id] ? <Text style={ui.sub}>Back in {blocked[friend.id]}s</Text>
              : friend.note || session.question(friend.id)
                ? <View style={[ui.center, { width: 48 }]}><TownIcon name={friend.note ? 'edit' : 'question'} color="#8B7460" size={20} /></View>
                : <Button icon="copy" label={`Copy password for ${friend.name}`} onPress={() => copy(friend)} />}
          </View>
        ))}
      </View>
      <View style={[ui.row, { justifyContent: 'center', flexWrap: 'wrap', gap: 2 }]}>
        <Wide plain icon="eyes" label="Password check-up" onPress={checkup} />
        {session.persistent && <Wide plain icon="inside" label="Bring passwords in" onPress={bring} />}
        {!!list.length && <Wide plain icon="done" label="Select several" onPress={select} />}
        {gone > 0 && <Wide plain icon="bin" label={`Recently deleted (${gone})`} onPress={bin} />}
      </View>
    </>
  );
}

export function RecentlyDeleted({ session, changed, restored }: {
  session: DemoSession;
  changed: () => void;
  restored: (friend: Friend) => void;
}) {
  const [, refresh] = useState(0);
  const list = session.deleted;
  const forever = (friends: Friend[]) => Alert.alert(
    friends.length === 1 ? `Delete ${friends[0]!.name} forever?` : `Delete all ${friends.length} forever?`,
    'This can’t be undone.',
    [{ text: 'Keep', style: 'cancel' }, { text: 'Delete forever', style: 'destructive', onPress: () => {
      if (session.deleteForever(friends.map(({ id }) => id))) refresh((n) => n + 1);
      changed();
    } }],
  );
  return (
    <>
      <PipSays text={list.length ? 'I keep these for 30 days, just in case.' : 'Nothing here. All tidy!'} />
      {list.map((friend) => {
        const days = Math.max(1, Math.ceil((friend.deletedAt! + keepDeletedMs - Date.now()) / 86_400_000));
        return (
          <View key={friend.id} style={[ui.entry, { gap: 6 }]}>
            <Badge mark={friend.badge} marker={friend.marker} />
            <View style={ui.fill}>
              <Text style={ui.name} numberOfLines={1}>{friend.name}</Text>
              <Text style={ui.sub}>{days === 1 ? '1 day left' : `${days} days left`}</Text>
            </View>
            <Button label={`Bring back ${friend.name}`} icon="reset" tint={mint} onPress={() => {
              if (session.restore([friend.id])) restored(friend);
              else changed();
            }} />
            <Button label={`Delete ${friend.name} forever`} icon="bin" tint={rose} onPress={() => forever([friend])} />
          </View>
        );
      })}
      {list.length > 1 && <Wide plain label="Delete all of these forever" onPress={() => forever(list)} />}
    </>
  );
}

