import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { DemoSession } from '../demo/session';
import { GamePress } from './Sakuga';
import { play } from './audio';
import { Badge, Button, Wide, ink, mint, ui } from './kit';
import type { Friend } from './model';
import { PipShow } from './PipSays';
import { refused } from './refused';

/** Which passwords could be better. Worked out on the phone each time it opens, and never kept. */
export function CheckUp({ session, choose, joined, lock }: {
  session: DemoSession;
  choose: (friend: Friend) => void;
  joined: (friend: Friend) => void;
  lock: () => void;
}) {
  const [found, check] = useState(() => session.checkup());
  const people = new Map(session.friends.map((friend) => [friend.id, friend]));
  const known = (ids: number[]) => ids.flatMap((id) => people.get(id) ?? []);
  const problems = found.twins.length + new Set([...found.reused.flat(), ...found.weak, ...found.old]).size;
  return (
    <>
      <PipShow act={problems ? 'think' : 'cheer'} then={problems ? undefined : 'hum'} text={!found.checked ? 'Nothing to check yet. Add a login first!'
        : !problems ? 'I checked every password. They all look great!'
          : found.twins.length === problems ? 'I’m seeing double! Shall we make them one?'
            : `${problems === 1 ? '1 thing' : `${problems} things`} to look at. No rush, start with the ones you care about most.`} />
      {found.twins.length > 0 && (
        <Part title="Twins" text="These look like the same login, saved more than once. If they’re really two, leave them.">
          {found.twins.map((ids) => (
            <Twins key={ids.join()} list={known(ids)} session={session} choose={choose} lock={lock} done={(friend) => {
              check(session.checkup());
              joined(friend);
            }} />
          ))}
        </Part>
      )}
      {found.reused.length > 0 && (
        <Part title="Used more than once" text="They’re wearing the same outfit! If one of these leaks, someone could try it on the others.">
          {found.reused.map((ids, i) => <View key={ids[0]} style={i ? { marginTop: 8 } : undefined}><People list={known(ids)} choose={choose} /></View>)}
        </Part>
      )}
      {found.weak.length > 0 && <Part title="Easy to guess" text="Short, common, or made from the name."><People list={known(found.weak)} choose={choose} /></Part>}
      {found.old.length > 0 && <Part title="Not changed in 2 years" text="Fine if they’re strong and used only once."><People list={known(found.old)} choose={choose} /></Part>}
      {problems > found.twins.length && <Text style={ui.sub}>To fix one: change it in the app or website first, then tap Edit here and save the new one.</Text>}
      <Text style={ui.sub}>Logins with a secret question aren’t checked, so nothing about them shows here.</Text>
    </>
  );
}

// Same login, saved more than once. The one with the right password stays and learns the rest.
function Twins({ list, session, choose, lock, done }: {
  list: Friend[]; session: DemoSession; choose: (friend: Friend) => void; lock: () => void; done: (friend: Friend) => void;
}) {
  const [picking, pick] = useState(false);
  const [open, show] = useState(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state !== 'active') show(false); });
    return () => subscription.remove();
  }, []);
  const passwords = list.map(({ id }) => { const result = session.reveal(id); return result.status === 'visible' ? result.value : ''; });
  const same = new Set(passwords).size === 1;
  function join(friend: Friend) {
    if (!session.join(list.map(({ id }) => id), friend.id)) {
      play('oops');
      return refused(session, lock);
    }
    play('success');
    done(friend);
  }
  return (
    <View style={{ gap: 7, marginBottom: 9 }}>
      {!picking ? <People list={list} choose={choose} where={(id) => session.placesOf(id).join(', ')} /> : (
        <>
          <View style={[ui.row, { gap: 8 }]}>
            <Text style={[ui.sub, ui.fill]}>Which password is right? I keep the other one under Earlier passwords.</Text>
            <Button icon={open ? 'hidden' : 'eyes'} label={open ? 'Hide the passwords' : 'Show the passwords'} onPress={() => show(!open)} />
          </View>
          {list.map((friend, i) => {
            const { changedAt } = session.about(friend.id);
            return (
              <GamePress key={friend.id} accessibilityRole="button" accessibilityLabel={`Use password ${i + 1}, ${friend.name}`} onPress={() => join(friend)}
                style={[ui.button, ui.row, { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: '#FFFDF4' }]}>
                <View style={ui.fill}>
                  <Text style={[ui.name, { fontFamily: open ? 'monospace' : 'Round' }]}>{open ? passwords[i] : '••••••••'}</Text>
                  <Text style={ui.sub} numberOfLines={1}>{[session.placesOf(friend.id)[0] ?? 'No website yet', changedAt && `saved ${new Date(changedAt).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}`].filter(Boolean).join(' · ')}</Text>
                </View>
                <TownIcon name="next" size={16} color={ink} />
              </GamePress>
            );
          })}
        </>
      )}
      {picking ? <Wide plain label="Not now" onPress={() => { pick(false); show(false); }} />
        : <Wide icon="skin" tint={mint} label="Make them one" onPress={() => { if (same) join(list[0]!); else pick(true); }} />}
    </View>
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
function People({ list, choose, where }: { list: Friend[]; choose: (friend: Friend) => void; where?: (id: number) => string }) {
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
            {where && <Text style={[ui.sub, { fontSize: 13 }]} numberOfLines={1}>{where(friend.id) || 'No website yet'}</Text>}
          </View>
          <TownIcon name="next" size={16} color={ink} />
        </GamePress>
      ))}
      {shown < list.length && <Wide plain label={`Show ${Math.min(some, list.length - shown)} more`} onPress={() => show(shown + some)} />}
    </View>
  );
}
