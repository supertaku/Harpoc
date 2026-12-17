import { GamePress as Pressable } from './Sakuga';
import { useContext, useEffect, useState, useRef } from 'react';
import { Alert, BackHandler, View, Text, useWindowDimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { Accelerometer } from 'expo-sensors';
import { type Direction, type Vector2 } from '../../contracts/world';
import { type Appearance } from '../../contracts/appearance';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import { type DemoSession } from '../demo/session';
import { CreditsModal } from '../credits/CreditsModal';
import { TownIcon } from '../../ui/TownIcon';
import { Pip } from './Speech';
import { PocketWorld } from './PocketWorld';
import { AddLogin, BadgePicker, Details, Lookup, MakeSpace, Sheet, SpaceGrid } from './Forms';
import { appearance, pack } from './Art';
import { Still, Button, ui, honey, mint, ink } from './kit';
import { capacity, type Friend, locate, members, neighbor, sample, spaces, templates } from './model';
import { arrival } from './geography';

// Only a visibility preference is persisted. No login or identity data leaves the demo session.
const badgePreference = () => new File(Paths.document, 'hide-resident-badges');
function visibleBadges() {
  try {
    return !badgePreference().exists;
  } catch {
    return true;
  }
}
const titles = {
  search: 'Find a login',
  add: 'New login',
  spaces: 'Spaces',
  create: 'New space',
  move: 'Move to',
  help: 'Pip’s field guide',
  detail: 'Login',
  badge: 'Floating badge',
  outfit: 'Style',
};
type Panel = keyof typeof titles;
type Props = {
  session: DemoSession;
  lock: () => void;
  town: () => void;
  photo?: string;
  photoId?: number;
  pick: (id?: number) => void;
  hidden: boolean;
};
export function Home({ session, lock, town, photo, photoId, pick, hidden }: Props) {
  const still = useContext(Still);
  const { width, height } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const [all, update] = useState(() =>
    sample.map((f) => (photo && photoId === f.id ? { ...f, badge: photo } : f)),
  );
  const [rooms, change] = useState(spaces);
  const [room, visit] = useState(0);
  const [page, flip] = useState(0);
  const [summon, beam] = useState<number>();
  const [follow, track] = useState<number>();
  const [positions, place] = useState<Record<string, Record<number, Vector2>>>({});
  const [panel, open] = useState<Panel | undefined>(photo && photoId === undefined ? 'add' : undefined);
  const [selected, select] = useState(0);
  const [draft, dress] = useState<Appearance>();
  const [badge, setBadge] = useState('');
  const [credits, credit] = useState(false);
  const [tilt, enable] = useState(false);
  const [blocked, block] = useState<Record<number, number>>({});
  const [note, say] = useState('');
  const firstPhoto = useRef(photoId === undefined ? photo : undefined);
  const [showBadges, setBadges] = useState(visibleBadges);
  function toggleBadges() {
    setBadges(!showBadges);
    try {
      const pref = badgePreference();
      if (showBadges) pref.write('1');
      else if (pref.exists) pref.delete();
    } catch {
      say('Preference changed for this visit only.');
    }
  }
  const zoom = useRef(0.82);
  const enter = useRef<Direction | undefined>(undefined);
  const [focus, refocus] = useState(0);
  const list = members(all, room);
  const pages = Math.max(1, Math.ceil(list.length / capacity));
  const visible = list.slice(page * capacity, (page + 1) * capacity);
  const f = all.find((item) => item.id === selected)!;
  const space = rooms[room]!;
  const theme = templates[space.theme]!;
  const running = Object.keys(blocked).length > 0;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () =>
        block((prev) =>
          Object.fromEntries(
            Object.keys(prev)
              .map((id) => [id, session.remaining(Number(id))])
              .filter(([, s]) => s),
          ),
        ),
      500,
    );
    return () => clearInterval(timer);
  }, [running, session]);
  useEffect(() => {
    const timer = setTimeout(() => say(''), 3100);
    return () => clearTimeout(timer);
  }, [note]);
  useEffect(() => {
    if (hidden) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (panel) close();
      else lock();
      return true;
    });
    return () => sub.remove();
  });
  useEffect(() => {
    if (panel || summon === undefined || hidden) return;
    const release = setTimeout(() => {
      place((old) => ({ ...old, [room]: { ...old[room], [summon]: { x: 0.5, y: 0.51 } } }));
      beam(undefined);
    }, 3200);
    return () => clearTimeout(release);
  }, [summon, room, panel, hidden]);
  function close() {
    if (panel === 'add') firstPhoto.current = undefined;
    open(undefined);
    dress(undefined);
  }
  function go(index: number, p = 0) {
    close();
    visit(index);
    flip(p);
    beam(undefined);
    track(undefined);
    refocus((n) => n + 1);
  }
  function choose(friend: Friend) {
    if (session.remaining(friend.id)) return;
    const target = locate(all, friend, room);
    go(target.room, target.page);
    beam(friend.id);
    select(friend.id);
    open('detail');
    if (!still) void Haptics.selectionAsync().catch(() => {});
  }
  function replace(friend: Friend) {
    update((old) => old.map((item) => (item.id === friend.id ? friend : item)));
  }
  function transfer(friend: Friend, dest: number, p?: Vector2) {
    if (session.remaining(friend.id)) return;
    const moved = { ...friend, space: dest };
    replace(moved);
    const next = all.map((item) => (item.id === friend.id ? moved : item));
    go(dest, locate(next, moved, dest).page);
    place((old) => ({ ...old, [dest]: { ...old[dest], [friend.id]: p ?? { x: 0.5, y: 0.51 } } }));
    if (!p) beam(friend.id);
    else track(friend.id);
    say(friend.name + ' → ' + rooms[dest]!.name);
  }
  function move(friend: Friend, p: Vector2, d?: Direction) {
    if (session.remaining(friend.id)) return;
    if (d) {
      transfer(friend, neighbor(room, d, rooms.length), arrival(d));
      return;
    }
    if (summon === friend.id) beam(undefined);
    place((old) => ({ ...old, [room]: { ...old[room], [friend.id]: p } }));
  }
  function run() {
    close();
    beam(undefined);
    block((old) => ({ ...old, [f.id]: session.remaining(f.id) }));
    say('Three misses! I’ll be back in 60 seconds.');
  }
  function photoPicker(id?: number) {
    Alert.alert(
      'Choose a demo badge',
      'Opening Photos locks Harpoc and clears demo edits. Use a non-private JPG, PNG or GIF up to 3 MB. Unlock again to use it.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Choose', onPress: () => pick(id) },
      ],
    );
  }
  const next = (d: Direction) => rooms[neighbor(room, d, rooms.length)]!.name;
  const help = () => {
    if (still) return;
    if (tilt) {
      enable(false);
      return;
    }
    void Accelerometer.isAvailableAsync()
      .then((ok) => {
        if (ok) {
          enable(true);
          close();
          say('Tilt your phone to slide the residents.');
        } else say('Motion sensor unavailable.');
      })
      .catch(() => say('Motion sensor unavailable.'));
  };
  if (panel === 'outfit' && draft && pack)
    return (
      <AppearanceEditor
        appearance={draft}
        manifest={pack}
        resetAppearance={appearance(f.sprite)!}
        residentLabel={f.name}
        onDraftChange={dress}
        reduceMotion={still}
        onCancel={close}
        onConfirm={() => {
          replace({ ...f, look: draft });
          close();
        }}
      />
    );
  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: '#A8ECDF' }}>
      <View
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden={!!panel}
        importantForAccessibility={panel ? 'no-hide-descendants' : 'auto'}
      >
        <PocketWorld
          zoom={zoom}
          showBadges={showBadges}
          enter={enter}
          key={room + '-' + page}
          focus={focus}
          theme={space.theme}
          friends={visible}
          width={width}
          height={height}
          positions={positions[room] ?? {}}
          onMove={move}
          onTap={choose}
          blocked={blocked}
          paused={!!panel || hidden}
          tilt={tilt}
          summon={summon}
          follow={follow}
          onSearch={() => open('search')}
          onGo={(d) => go(neighbor(room, d, rooms.length))}
          labels={{ north: next('north'), south: next('south'), west: next('west'), east: next('east') }}
        />
        <View
          pointerEvents="box-none"
          style={[
            ui.row,
            {
              position: 'absolute',
              top: safe.top + 10,
              left: 16,
              right: 16,
              justifyContent: 'space-between',
            },
          ]}
        >
          <Button label="Pip’s guide and settings" onPress={() => open('help')}>
            <Pip size={42} />
          </Button>
          <Pressable
            accessibilityLabel={'Change space, ' + space.name}
            accessibilityRole="button"
            onPress={() => open('spaces')}
            style={[ui.button, ui.row, { paddingHorizontal: 12, flexShrink: 1, backgroundColor: theme.tint }]}
          >
            <Text style={[ui.title, { fontSize: 21, flexShrink: 1 }]} numberOfLines={1}>
              {space.name}
            </Text>
            <TownIcon name="down" size={17} color={ink} />
          </Pressable>
          <Button label="Lock and clear demo" icon="lock" onPress={lock} />
        </View>
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            alignItems: 'center',
            bottom: safe.bottom + 15,
            left: 8,
            right: 8,
            gap: 12,
          }}
        >
          {!!note && (
            <Text
              accessibilityLiveRegion="polite"
              style={[ui.sub, { padding: 10, backgroundColor: '#FFFCED', borderRadius: 12 }]}
            >
              {note}
            </Text>
          )}
          {pages > 1 && (
            <View style={ui.row}>
              {Array.from({ length: pages }, (_, i) => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={'Page ' + (i + 1)}
                  onPress={() => go(room, i)}
                  hitSlop={10}
                  style={{
                    height: 12,
                    width: i === page ? 30 : 12,
                    borderRadius: 7,
                    borderWidth: 1.5,
                    borderColor: ink,
                    backgroundColor: i === page ? honey : 'white',
                  }}
                />
              ))}
            </View>
          )}
          {!list.length && (
            <Text style={[ui.name, { padding: 10, borderRadius: 14, backgroundColor: '#FFFFEC' }]}>
              Tap + or bring a friend here.
            </Text>
          )}
          <View style={[ui.row, { gap: 20 }]}>
            <Button label="All spaces" icon="layers" onPress={() => open('spaces')} />
            <Button label="Search all logins" icon="find" big tint={honey} onPress={() => open('search')} />
            <Button label="Add login" icon="add" onPress={() => open('add')} />
          </View>
        </View>
      </View>
      {panel && (
        <Sheet key={panel} title={panel === 'detail' ? f.name : titles[panel]} close={close}>
          {panel === 'search' && <Lookup all={all} rooms={rooms} blocked={blocked} choose={choose} />}
          {panel === 'detail' && (
            <Details
              friend={f}
              session={session}
              run={run}
              move={() => open('move')}
              badge={() => {
                setBadge(f.badge);
                open('badge');
              }}
              style={() => {
                if (pack) {
                  dress(f.look ?? appearance(f.sprite));
                  open('outfit');
                } else {
                  replace({ ...f, sprite: (f.sprite + 1) % 6 });
                  close();
                }
              }}
            />
          )}
          {panel === 'badge' && (
            <>
              <BadgePicker
                badge={badge}
                set={setBadge}
                pick={() => {
                  if (f.id < sample.length) photoPicker(f.id);
                  else
                    Alert.alert(
                      'Session-only login',
                      'Photos resets your demo. Pick a picture first when adding a new login, or use an emoji here.',
                    );
                }}
              />
              <Button
                label="Save badge"
                icon="done"
                disabled={!badge.trim()}
                tint={mint}
                onPress={() => {
                  replace({ ...f, badge });
                  close();
                }}
              />
            </>
          )}
          {panel === 'add' && (
            <AddLogin
              session={session}
              photo={firstPhoto.current}
              pick={() => photoPicker()}
              rooms={rooms}
              initial={room}
              id={all.length}
              save={(friend) => {
                const next = [...all, friend];
                update(next);
                go(friend.space, locate(next, friend, friend.space).page);
                beam(friend.id);
                say('Added for this session.');
              }}
            />
          )}
          {panel === 'spaces' && (
            <>
              <View style={ui.row}>
                <Button
                  icon="map"
                  label="Explore the full town"
                  onPress={() => {
                    close();
                    town();
                  }}
                />
                <Text style={[ui.sub, ui.fill]}>Everyday shows all logins.</Text>
                <Button label="Create space" icon="add" tint={mint} onPress={() => open('create')} />
              </View>
              <SpaceGrid list={rooms} selected={room} choose={(i) => go(i)} />
            </>
          )}
          {panel === 'move' && <SpaceGrid list={rooms} selected={f.space} choose={(i) => transfer(f, i)} />}
          {panel === 'create' && (
            <MakeSpace
              rooms={rooms}
              save={(r) => {
                change([...rooms, r]);
                go(rooms.length);
              }}
            />
          )}
          {panel === 'help' && (
            <>
              <View style={ui.row}>
                <Pip size={52} />
                <Text style={[ui.name, ui.fill]}>Badges mark logins. Tap their owners to open them.</Text>
              </View>
              <Text style={ui.sub}>
                Search by email to find every app that uses it. The glowing pad brings your pick to the
                center.
              </Text>
              <Text style={ui.sub}>
                Pinch to zoom. Pan past an edge and hold to travel. Lift or pull back to cancel. Bring two
                residents together to chat.
              </Text>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: showBadges }}
                accessibilityLabel="Show login badges"
                onPress={toggleBadges}
                style={[
                  ui.row,
                  ui.button,
                  { paddingHorizontal: 14, backgroundColor: showBadges ? mint : undefined },
                ]}
              >
                <TownIcon name={showBadges ? 'eyes' : 'hidden'} size={23} color={ink} />
                <Text style={[ui.name, ui.fill]}>Login badges</Text>
                <Text style={ui.sub}>{showBadges ? 'Shown' : 'Hidden'}</Text>
              </Pressable>
              <Text style={ui.sub}>
                Only use fictional details. Locking or leaving clears your changes. Questions are a demo
                interaction.
              </Text>
              <View style={ui.row}>
                <Button
                  label="Toggle tilt"
                  icon="tilt"
                  disabled={still}
                  tint={tilt ? mint : undefined}
                  onPress={help}
                />
                <Text style={[ui.name, ui.fill]}>
                  {still ? 'Reduced motion' : tilt ? 'Tilt on' : 'Tilt off'}
                </Text>
                <Button label="Credits" icon="info" onPress={() => credit(true)} />
                <Button
                  label="Explore full town"
                  icon="map"
                  onPress={() => {
                    close();
                    town();
                  }}
                />
              </View>
            </>
          )}
        </Sheet>
      )}
      <CreditsModal visible={credits} onClose={() => credit(false)} reduceMotion={still} />
    </View>
  );
}
