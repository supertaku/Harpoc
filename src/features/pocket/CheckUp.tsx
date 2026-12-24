import { useState } from 'react';
import { Text, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { DemoSession } from '../demo/session';
import { GamePress } from './Sakuga';
import { Badge, Wide, ink, ui } from './kit';
import type { Friend } from './model';
import { PipShow } from './PipSays';

/** Which passwords could be better. Worked out on the phone each time it opens, and never kept. */
export function CheckUp({ session, choose }: { session: DemoSession; choose: (friend: Friend) => void }) {
  const [found] = useState(() => session.checkup());
  const people = new Map(session.friends.map((friend) => [friend.id, friend]));
  const known = (ids: number[]) => ids.flatMap((id) => people.get(id) ?? []);
  const problems = new Set([...found.reused.flat(), ...found.weak, ...found.old]).size;
  return (
    <>
      <PipShow act={problems ? 'think' : 'cheer'} then={problems ? undefined : 'hum'} text={!found.checked ? 'Nothing to check yet. Add a login first!'
        : !problems ? 'I checked every password. They all look great!'
          : `${problems === 1 ? '1 login' : `${problems} logins`} could use a better password. No rush, start with the ones you care about most.`} />
      {found.reused.length > 0 && (
        <Part title="Used more than once" text="If one of these leaks, someone could try it on the others.">
          {found.reused.map((ids, i) => <View key={ids[0]} style={i ? { marginTop: 8 } : undefined}><People list={known(ids)} choose={choose} /></View>)}
        </Part>
      )}
      {found.weak.length > 0 && <Part title="Easy to guess" text="Short, common, or made from the name."><People list={known(found.weak)} choose={choose} /></Part>}
      {found.old.length > 0 && <Part title="Not changed in 2 years" text="Fine if they’re strong and used only once."><People list={known(found.old)} choose={choose} /></Part>}
      {problems > 0 && <Text style={ui.sub}>To fix one: change it in the app or website first, then tap Edit here and save the new one.</Text>}
      <Text style={ui.sub}>Logins with a secret question aren’t checked, so nothing about them shows here.</Text>
    </>
  );
}

function Part({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <View>
      <Text accessibilityRole="header" style={ui.name}>{title}</Text>
      <Text style={[ui.sub, { marginBottom: 6 }]}>{text}</Text>
      {children}
    </View>
  );
}

const some = 20;
function People({ list, choose }: { list: Friend[]; choose: (friend: Friend) => void }) {
  const [shown, show] = useState(some);
  return (
    <View style={{ borderRadius: 14, backgroundColor: '#FFF3D6', paddingHorizontal: 9 }}>
      {list.slice(0, shown).map((friend) => (
        <GamePress key={friend.id} accessibilityRole="button" accessibilityLabel={`${friend.name}, ${friend.identity}`}
          onPress={() => choose(friend)} style={[ui.entry, { gap: 8, minHeight: 54 }]}>
          <Badge mark={friend.badge} marker={friend.marker} />
          <View style={ui.fill}>
            <Text style={ui.name} numberOfLines={1}>{friend.name}</Text>
            <Text style={ui.sub} numberOfLines={1}>{friend.identity}</Text>
          </View>
          <TownIcon name="next" size={16} color={ink} />
        </GamePress>
      ))}
      {shown < list.length && <Wide plain label={`Show ${Math.min(some, list.length - shown)} more`} onPress={() => show(shown + some)} />}
    </View>
  );
}
