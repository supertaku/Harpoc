import { useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { Alert } from './Ask';
import { TownIcon } from '../../ui/TownIcon';
import { words } from '../../copy';
import type { AutofillApp } from '../demo/autofill';
import type { DemoSession } from '../demo/session';
import { play } from './audio';
import { GamePress } from './Sakuga';
import { Button, Field, Wide, cream, ink, mint, ui } from './kit';
import type { Friend } from './model';

// Where Harpoc fills this login in. Usually learned by itself the first time someone signs in.
export function FillsIn({ session, friend }: { session: DemoSession; friend: Friend }) {
  const [apps, showApps] = useState<AutofillApp[]>();
  const [query, search] = useState('');
  const [site, type] = useState<string>();
  const [message, say] = useState('');
  const [, refresh] = useState(0);
  if (!session.fillAvailable || friend.note) return null;
  if (session.question(friend.id)) return <Text style={ui.sub}>{words.questionStopsFill}</Text>;
  const links = session.fillsIn(friend.id);
  const places = [
    ...(links?.apps ?? []).map((app) => ({ key: app.packageName, label: app.label, icon: 'phone' as const,
      remove: () => session.removeApp(friend.id, app.packageName) })),
    ...(links?.sites ?? []).map((name) => ({ key: 'site:' + name, label: name, icon: 'globe' as const,
      remove: () => session.removeSite(friend.id, name) })),
  ];
  function done(ok: unknown, failed: string) {
    say(ok ? '' : failed);
    play(ok ? 'save' : 'oops');
    refresh((n) => n + 1);
    return ok;
  }
  const matches = apps?.filter((app) => app.label.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.name}>Where I fill it in</Text>
      {!places.length && <Text style={ui.sub}>{words.askFirst}</Text>}
      {places.map((place) => (
        <View key={place.key} style={[ui.row, { backgroundColor: '#E6F8EE', borderRadius: 15, paddingLeft: 13, minHeight: 50 }]}>
          <TownIcon name={place.icon} size={19} color={ink} />
          <Text style={[ui.name, ui.fill]} numberOfLines={1}>{place.label}</Text>
          <GamePress accessibilityRole="button" accessibilityLabel={`Stop filling in ${place.label}`}
            onPress={() => done(place.remove(), words.notSaved)} style={[ui.center, { width: 50, height: 50 }]}>
            <TownIcon name="close" size={17} color="#735949" />
          </GamePress>
        </View>
      ))}
      {site !== undefined && (
        <View style={ui.row}>
          <Field style={ui.fill} placeholder="example.com" accessibilityLabel="Website" autoFocus keyboardType="url"
            maxLength={2000} value={site} onChangeText={type} />
          <Button icon="done" label="Save website" tint={mint} disabled={!site.trim()} onPress={() => {
            if (done(session.addSite(friend.id, site), words.badSite)) type(undefined);
          }} />
        </View>
      )}
      {!!message && <Text accessibilityRole="alert" style={ui.sub}>{message}</Text>}
      <View style={[ui.row, { gap: 8 }]}>
        <View style={ui.fill}>
          <Wide icon="phone" label="Add app" onPress={() => { search(''); showApps(session.apps()); }} />
        </View>
        <View style={ui.fill}>
          <Wide icon="globe" label="Add site" onPress={() => { say(''); type(site === undefined ? '' : undefined); }} />
        </View>
      </View>
      <Modal transparent animationType="fade" visible={!!apps} onRequestClose={() => showApps(undefined)}>
        <View style={[ui.center, { flex: 1, backgroundColor: '#25162790', padding: 18 }]}>
          <View accessibilityViewIsModal style={[ui.panel, { backgroundColor: cream, maxHeight: '82%', width: '100%', maxWidth: 520 }]}>
            <View style={ui.row}>
              <Text accessibilityRole="header" style={[ui.title, ui.fill]}>Which app?</Text>
              <Button icon="close" label="Close" onPress={() => showApps(undefined)} />
            </View>
            <Field placeholder="Search your apps" value={query} onChangeText={search} spellCheck={false} />
            <ScrollView keyboardShouldPersistTaps="handled">
              {matches?.map((app) => (
                <GamePress key={app.packageName} accessibilityRole="button" style={[ui.entry, { minHeight: 56 }]}
                  onPress={() => Alert.alert(`Fill in ${app.label}?`, 'Only choose apps you trust with this login.', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Yes, fill it in', onPress: () => {
                      showApps(undefined);
                      done(session.addApp(friend.id, app), words.notSaved);
                    } },
                  ])}>
                  <TownIcon name="phone" size={21} color={ink} />
                  <View style={ui.fill}>
                    <Text style={ui.name}>{app.label}</Text>
                    <Text style={[ui.sub, { fontSize: 12 }]} numberOfLines={1}>{app.packageName}</Text>
                  </View>
                </GamePress>
              ))}
              {!matches?.length && <Text style={ui.sub}>No app by that name.</Text>}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
