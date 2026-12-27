import { useState } from 'react';
import { Text, View } from 'react-native';
import { Alert } from './Ask';
import { TownIcon } from '../../ui/TownIcon';
import { words } from '../../copy';
import type { AutofillApp } from '../demo/autofill';
import type { DemoSession } from '../demo/session';
import { play } from './audio';
import { GamePress } from './Sakuga';
import { Button, Field, Labelled, ink, mint, ui } from './kit';
import type { Friend } from './model';
import { AppPicker, PlaceButtons } from './WhereUsed';

// Where Harpoc fills this login in. Usually learned by itself the first time someone signs in.
export function FillsIn({ session, friend }: { session: DemoSession; friend: Friend }) {
  const [apps, showApps] = useState<AutofillApp[]>();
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
  return (
    <Labelled label="Where I fill it in">
      {!places.length && <Text style={ui.sub}>{words.askFirst}</Text>}
      <PlaceButtons names={['Add app', 'Add website']} app={() => showApps(session.apps())} site={() => { say(''); type(site === undefined ? '' : undefined); }}
        box={(site !== undefined || !!message) && (
          <>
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
          </>
        )}>
        {places.map((place) => (
          <View key={place.key} style={[ui.row, { gap: 7, backgroundColor: mint, borderRadius: 22, paddingLeft: 13, minHeight: 44, maxWidth: '100%' }]}>
            <TownIcon name={place.icon} size={17} color={ink} />
            <Text style={[ui.name, { fontSize: 15, flexShrink: 1 }]} numberOfLines={1}>{place.label}</Text>
            <GamePress accessibilityRole="button" accessibilityLabel={`Stop filling in ${place.label}`}
              onPress={() => done(place.remove(), words.notSaved)} style={[ui.center, { width: 42, height: 44 }]}>
              <TownIcon name="close" size={14} color={ink} />
            </GamePress>
          </View>
        ))}
      </PlaceButtons>
      <AppPicker apps={apps} close={() => showApps(undefined)} pick={(app) => Alert.alert(`Fill in ${app.label}?`, words.trustApps, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Yes, fill it in', onPress: () => {
          showApps(undefined);
          done(session.addApp(friend.id, app), words.notSaved);
        } },
      ])} />
    </Labelled>
  );
}
