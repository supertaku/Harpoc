import { Children, useContext, useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { words } from '../../copy';
import type { AutofillApp } from '../demo/autofill';
import type { DemoSession, Places } from '../demo/session';
import { matchApps } from './appMatch';
import { Arrive } from './Arrive';
import { play } from './audio';
import { GamePress } from './Sakuga';
import { Button, Field, Labelled, Spot, calm, cream, ink, mint, ui } from './kit';
import { Reveal, type Part } from './Sheet';

export function AppPicker({ apps, pick, close }: { apps?: AutofillApp[]; pick: (app: AutofillApp) => void; close: () => void }) {
  const [query, search] = useState('');
  const matches = apps?.filter((app) => app.label.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Modal transparent animationType="fade" visible={!!apps} onShow={() => search('')} onRequestClose={close}>
      <View style={[ui.center, { flex: 1, backgroundColor: '#25162790', padding: 18 }]}>
        <View accessibilityViewIsModal style={[ui.panel, { backgroundColor: cream, maxHeight: '82%', width: '100%', maxWidth: 520 }]}>
          <View style={ui.row}>
            <Text accessibilityRole="header" style={[ui.title, ui.fill]}>Which app?</Text>
            <Button icon="close" label="Close" onPress={close} />
          </View>
          <Field placeholder="Search your apps" value={query} onChangeText={search} spellCheck={false} />
          <ScrollView keyboardShouldPersistTaps="handled">
            {matches?.map((app) => (
              <GamePress key={app.packageName} accessibilityRole="button" style={[ui.entry, { minHeight: 56 }]} onPress={() => pick(app)}>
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
  );
}

/** The apps and websites chosen for a login that isn't saved yet. */
export function usePlaces(session: DemoSession) {
  const [{ apps, sites }, set] = useState<Places>({ apps: [], sites: [] });
  // A website being typed. Undefined while the box is closed.
  const [typing, type] = useState<string>();
  const [message, say] = useState('');
  const withSite = (address: string): Places | undefined => {
    const site = session.cleanSite(address);
    return site ? { apps, sites: [...sites.filter((item) => item !== site), site] } : undefined;
  };
  return {
    apps, sites, typing, message,
    type: (text?: string) => { say(''); type(text); },
    toggleApp: (app: AutofillApp) => set({ sites, apps: apps.some(({ packageName }) => packageName === app.packageName)
      ? apps.filter(({ packageName }) => packageName !== app.packageName) : [...apps, app] }),
    dropSite: (site: string) => set({ apps, sites: sites.filter((item) => item !== site) }),
    /** Everything chosen, with a website that is still in the box. Undefined when that one can't be used. */
    finish(address = typing ?? ''): Places | undefined {
      if (!address.trim()) return { apps, sites };
      const next = withSite(address);
      if (next) set(next);
      say(next ? '' : words.badSite);
      if (next) type(undefined);
      return next;
    },
  };
}

function Chip({ icon, label, name, on, tint, press }: {
  icon: TownGlyph; label: string; name: string; on: boolean; tint: string; press: () => void;
}) {
  return (
    <GamePress cue="switch" accessibilityRole="checkbox" accessibilityLabel={name} accessibilityState={{ checked: on }} onPress={press}
      style={[ui.row, { gap: 7, minHeight: 44, maxWidth: '100%', paddingHorizontal: 13, borderRadius: 22, borderWidth: 2, borderColor: ink, backgroundColor: tint }]}>
      <TownIcon name={icon} size={17} color={ink} />
      <Text style={[ui.name, { flexShrink: 1, fontSize: 15 }]} numberOfLines={1}>{label}</Text>
    </GamePress>
  );
}

/** App and Site stay side by side on the same spot. Whatever is added goes below them, and wraps when a line is full. */
export function PlaceButtons({ app, site, names, box, children }: {
  app: () => void; site: () => void; names: [app: string, site: string];
  /** Where a website is typed. It opens right under its button. */
  box?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={[ui.row, { gap: 8 }]}>
        <PlaceButton icon="phone" label="App" name={names[0]} press={app} />
        <PlaceButton icon="globe" label="Site" name={names[1]} press={site} />
      </View>
      {box}
      {Children.toArray(children).length > 0 && <View style={[ui.row, { flexWrap: 'wrap', gap: 7 }]}>{children}</View>}
    </View>
  );
}
const PlaceButton = ({ icon, label, name, press }: { icon: TownGlyph; label: string; name: string; press: () => void }) => (
  <GamePress accessibilityRole="button" accessibilityLabel={name} onPress={press} style={[ui.button, calm, ui.fill, { flexDirection: 'row', gap: 9 }]}>
    <Spot icon={icon} size={30} />
    <Text style={ui.name}>{label}</Text>
  </GamePress>
);

/**
 * Right under the name of a new login. An app that sounds like it is one tap away, and nothing is connected without that tap.
 * It may stay empty: the first time someone signs in, Harpoc asks which login to use.
 */
export function WhereUsed({ session, name, places, next }: {
  session: DemoSession; name: string; places: ReturnType<typeof usePlaces>;
  /** Runs once an app or website is connected, so the person is led to the next box. */
  next: () => void;
}) {
  const [apps, list] = useState<AutofillApp[]>();
  const [picking, pick] = useState(false);
  const { apps: chosen, sites, typing, message } = places;
  const asked = name.trim().length > 1;
  // Reading every app takes a moment, so it waits for a pause in the typing and happens once.
  useEffect(() => {
    if (!asked || apps) return;
    const timer = setTimeout(() => list(session.apps()), 350);
    return () => clearTimeout(timer);
  }, [asked, apps, name, session]);
  const has = (app: AutofillApp) => chosen.some(({ packageName }) => packageName === app.packageName);
  const offers = matchApps(name, apps ?? []).filter((app) => !has(app));
  // Two apps with one name: show which is which.
  const title = (app: AutofillApp) => (apps ?? []).filter(({ label }) => label === app.label).length > 1 ? `${app.label} (${app.packageName})` : app.label;
  const named = /\w\.\w/.test(name) ? session.cleanSite(name.trim()) : undefined;
  // One question at a time: this one comes once there is a name.
  const shown = asked || chosen.length > 0 || sites.length > 0 || typing !== undefined;
  // The keyboard is open while someone types, so App and Site, the website box, an offer or a "try again" slide up from behind it.
  const block = useRef<Part>(null), reveal = useContext(Reveal);
  const writing = typing !== undefined;
  const offered = [...offers.map(({ packageName }) => packageName), named ?? ''].join();
  useEffect(() => {
    if (shown && block.current) reveal(block.current);
  }, [shown, writing, offered, message, reveal]);
  if (!shown) return null;
  return (
    <View ref={block} collapsable={false}><Arrive from={-8}><Labelled label="Where do you use it?" done={chosen.length + sites.length > 0} aside={!chosen.length && !sites.length ? <Text style={ui.sub}>Optional</Text> : undefined}>
      <PlaceButtons names={['Choose an app', 'Type a website']} app={() => { if (!apps) list(session.apps()); pick(true); }}
        site={() => places.type(typing === undefined ? '' : undefined)}
        box={typing !== undefined && (
          <>
            <View style={ui.row}>
              <Field style={ui.fill} placeholder="example.com" accessibilityLabel="Website" autoFocus keyboardType="url"
                maxLength={2000} value={typing} onChangeText={places.type} submitBehavior="submit" onSubmitEditing={() => { if (places.finish()) next(); }} />
              <Button icon="done" label="Connect website" tint={mint} disabled={!typing.trim()} onPress={() => { const fine = places.finish(); play(fine ? 'save' : 'oops'); if (fine) next(); }} />
            </View>
            {!!message && <Text accessibilityRole="alert" style={[ui.sub, { fontSize: 13 }]}>{message}</Text>}
          </>
        )}>
        {chosen.map((app) => <Chip key={app.packageName} on icon="done" label={title(app)} name={`Connected to ${title(app)}`} tint={mint} press={() => places.toggleApp(app)} />)}
        {sites.map((site) => <Chip key={'site:' + site} on icon="done" label={site} name={`Connected to ${site}`} tint={mint} press={() => places.dropSite(site)} />)}
        {offers.map((app) => <Chip key={app.packageName} on={false} icon="add" label={title(app)} name={`Connect ${title(app)}`} tint="#FFFDF6" press={() => { places.toggleApp(app); next(); }} />)}
        {!!named && !sites.includes(named) && <Chip on={false} icon="add" label={named} name={`Connect ${named}`} tint="#FFFDF6" press={() => { if (places.finish(named)) next(); }} />}
      </PlaceButtons>
      {chosen.length > 0 && <Text style={[ui.sub, { fontSize: 13 }]}>{words.trustApps}</Text>}
      <AppPicker apps={picking ? apps : undefined} close={() => pick(false)} pick={(app) => { pick(false); if (!has(app)) places.toggleApp(app); next(); }} />
    </Labelled></Arrive></View>
  );
}
