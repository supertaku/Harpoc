import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Alert } from './Ask';
import { TownIcon } from '../../ui/TownIcon';
import { keepDeletedMs, type DemoSession } from '../demo/session';
import { GamePress } from './Sakuga';
import { Badge, Button, Choice, Field, Inside, NewTag, Wide, honey, mint, rose, ui } from './kit';
import { isNew, search, type Friend, type Space, lookOf } from './model';
import { PipSays, PipShow } from './PipSays';
import { Footer } from './Sheet';

export function MyLogins({ all, rooms, blocked, session, focus, choose, copy, add, select, bin, bring, checkup }: {
  all: Friend[];
  rooms: Space[];
  blocked: Record<number, number>;
  session: DemoSession;
  focus: boolean;
  choose: (friend: Friend) => void;
  copy: (friend: Friend) => void;
  add: () => void;
  // Tick several of the logins being looked at.
  select: (ids: number[]) => void;
  bin: () => void;
  bring: () => void;
  checkup: () => void;
}) {
  const [query, find] = useState('');
  const [place, filter] = useState<number>();
  const kept = all.filter((friend) => !friend.empty);
  const places = (id: number) => session.placesOf(id);
  const list = search(kept, rooms, query, places)
    .filter((friend) => place === undefined || friend.space === place)
    .sort((a, b) => a.name.localeCompare(b.name));
  const used = rooms.map((room, i) => ({ ...room, i })).filter(({ i }) => kept.some((friend) => friend.space === i));
  const gone = session.deleted.length;
  // Two rows that read the same also say where each one is used.
  const written = ({ name, identity }: Friend) => `${name}\n${identity}`.toLowerCase();
  const counts = new Map<string, number>();
  for (const friend of kept) counts.set(written(friend), (counts.get(written(friend)) ?? 0) + 1);
  const where = (friend: Friend) => friend.note || counts.get(written(friend)) === 1 ? '' : places(friend.id).join(', ') || 'No website yet';
  if (!kept.length)
    return (
      <>
        <PipShow act="letter" then="think" text="It’s quiet in here! Add a login and someone will move in to look after it." />
        <Wide label="Add my first login" icon="add" look="main" onPress={add} />
        {session.persistent && <Wide label="Bring many at once" icon="inside" onPress={bring} />}
        {gone > 0 && <Wide icon="bin" label={`Recently deleted (${gone})`} onPress={bin} />}
      </>
    );
  return (
    <>
      <Field placeholder="Search name, email or website" value={query} onChangeText={find} autoFocus={focus} spellCheck={false} />
      {used.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 7, paddingBottom: 3 }}>
          {[undefined, ...used].map((room) => (
            <Choice key={room?.i ?? 'all'} role="button" on={place === room?.i} onPress={() => filter(room?.i)}
              label={room ? `${lookOf(room.theme).mark} ${room.name}` : 'Everywhere'} />
          ))}
        </ScrollView>
      )}
      {!list.length && (
        <PipShow act="find" text="Hmm, I can’t find that one. Try a shorter word." />
      )}
      <View>
        {list.map((friend) => (
          <View key={friend.id} style={[ui.entry, { gap: 6 }]}>
            <GamePress accessibilityRole="button" accessibilityLabel={[friend.name, friend.identity, isNew(friend, rooms) && 'new', where(friend)].filter(Boolean).join(', ')}
              disabled={!!blocked[friend.id]} onPress={() => choose(friend)} style={[ui.row, ui.fill, { minHeight: 52 }]}>
              <Badge mark={friend.badge} marker={friend.marker} />
              <View style={ui.fill}>
                <View style={[ui.row, { gap: 6 }]}>
                  <Text style={[ui.name, { flexShrink: 1 }]} numberOfLines={1}>{friend.name}</Text>
                  {isNew(friend, rooms) && <NewTag />}
                </View>
                <Text style={ui.sub} numberOfLines={1}>{friend.identity}</Text>
                {!!where(friend) && <Text style={[ui.sub, { fontSize: 13 }]} numberOfLines={1}>{where(friend)}</Text>}
              </View>
            </GamePress>
            {blocked[friend.id] ? <Text style={ui.sub}>Back in {blocked[friend.id]}s</Text>
              : friend.note || session.question(friend.id)
                ? <View style={[ui.center, { width: 46 }]}><TownIcon name={friend.note ? 'edit' : 'question'} color="#8B7460" size={20} /></View>
                : <Inside icon="copy" label={`Copy password for ${friend.name}`} onPress={() => copy(friend)} />}
          </View>
        ))}
      </View>
      {/* Always in reach, however long the list is: what to do with it on the left, adding on the right. */}
      <Footer>
        <View style={[ui.row, { gap: 10, paddingTop: 8 }]}>
          <Button icon="select" label="Select several" disabled={!list.length} onPress={() => select(list.map(({ id }) => id))} />
          <Button icon="shield" label="Password check-up" onPress={checkup} />
          {gone > 0 && <Button icon="bin" label={`Recently deleted (${gone})`} onPress={bin} />}
          <View style={ui.fill} />
          <Button icon="add" label="Add a login" tint={honey} onPress={add} />
        </View>
      </Footer>
    </>
  );
}

export function RecentlyDeleted({ session, changed, restored, opened }: {
  session: DemoSession;
  changed: () => void;
  restored: (friend: Friend) => void;
  // It was here already, so go there instead.
  opened: (id: number) => void;
}) {
  const [, refresh] = useState(0);
  const list = session.deleted;
  const back = (friend: Friend) => (session.restore([friend.id]) ? restored(friend) : changed());
  function bringBack(friend: Friend) {
    const twin = session.twinOf(friend.id);
    if (!twin || twin.friend.deletedAt) return back(friend);
    const same = twin.like === 'sure';
    Alert.alert('Wait… twins?!', `${twin.friend.name} is already here with this username${same ? ' for the same app or website.' : '. Bring this one back too?'}`, [
      { text: 'Open the one here', onPress: () => opened(twin.friend.id) },
      ...(same ? [] : [{ text: 'Bring it back too', onPress: () => back(friend) }]),
      { text: 'Leave it', style: 'cancel' },
    ], { pip: 'twins' });
  }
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
            <Button label={`Bring back ${friend.name}`} icon="reset" tint={mint} onPress={() => bringBack(friend)} />
            <Button label={`Delete ${friend.name} forever`} icon="bin" tint={rose} onPress={() => forever([friend])} />
          </View>
        );
      })}
      {list.length > 1 && <Wide look="danger" icon="bin" label="Delete all of these forever" onPress={() => forever(list)} />}
    </>
  );
}

