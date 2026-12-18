import { useQuiet, MoonButton, QuietSettings, quietPip } from './QuietHours';
import { usePreview, useDaylight } from './Lighting';
import { soundsEnabled, setSounds, play } from './audio';
import { GamePress as Pressable } from './Sakuga';
import { useContext, useMemo, useEffect, useState, useRef } from 'react';
import { BackHandler, Image, View, Text, useWindowDimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { type Direction, type Vector2 } from '../../contracts/world';
import { type Appearance } from '../../contracts/appearance';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import type { LockSetting } from '../demo/symbolLock';
import { type DemoSession } from '../demo/session';
import { CreditsModal } from '../credits/CreditsModal';
import { TownIcon } from '../../ui/TownIcon';
import { Pip, Speech } from './Speech';
import { PocketWorld } from './PocketWorld';
import { WriteNote, AddLogin, BadgePicker, Details, Lookup, MakeSpace, Sheet, SpaceGrid } from './Forms';
import { appearance, pack } from './Art';
import { Still, Button, ui, honey, mint, ink } from './kit';
import { capacity, type Friend, locate, members, neighbor, sample, spaces, templates } from './model';
import { arrival } from './geography';
import { clearRemovedImages } from './badgeLibrary';
import { AutofillSettings } from '../demo/AutofillControls';

// Resident mappings and account data stay in the unlocked session.
const badgePreference = () => new File(Paths.document, 'hide-resident-badges');
function visibleBadges() {
  try {
    return !badgePreference().exists;
  } catch {
    return true;
  }
}
const titles = {
  search: 'Find a resident',
  memory: 'Private note',
  add: 'New login',
  spaces: 'Spaces',
  create: 'New space',
  move: 'Move to',
  help: 'Settings',
  detail: 'Login',
  badge: 'Choose a badge',
  visitor: 'A new friend',
  outfit: 'Style',
};
type Panel = keyof typeof titles;
type Props = {
  method: LockSetting;
  switchMethod?: (method: LockSetting) => void;
  session: DemoSession;
  lock: () => void;
  town: () => void;
  hidden: boolean;
};
export function Home({ method, switchMethod, session, lock, town, hidden }: Props) {
  const still = useContext(Still);
  useEffect(() => clearRemovedImages(), []);
  const { active: quiet } = useQuiet();
  const wasQuiet = useRef(quiet);
  const { local, show: preview } = usePreview();
  const phase = useDaylight();
  useEffect(() => () => preview(undefined), [preview]);
  const { width, height } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const [all, update] = useState(sample);
  const [rooms, change] = useState(spaces);
  const [room, visit] = useState(0);
  const [page, flip] = useState(0);
  const [visitor, assign] = useState<number>();
  const [arriving, arrive] = useState<number>();
  const claimed = useMemo(
    () =>
      new Set(
        all
          .filter((person) => person.originRoom === room)
          .map((person) => person.originSprite ?? person.sprite),
      ),
    [all, room],
  );
  const [summon, beam] = useState<number>();
  const [follow, track] = useState<number>();
  const [positions, place] = useState<Record<string, Record<number, Vector2>>>({});
  const [panel, open] = useState<Panel>();
  const [selected, select] = useState(0);
  const [draft, dress] = useState<Appearance>();
  const [marker, setMarker] = useState<number>();
  const [badge, setBadge] = useState('');
  const [head, setHead] = useState<string>();
  const [credits, credit] = useState(false);
  const [audible, changeAudio] = useState(soundsEnabled);
  const [blocked, block] = useState<Record<number, number>>({});
  const [note, say] = useState('');
  const [shush, setShush] = useState(false);
  useEffect(() => {
    if (quiet === wasQuiet.current) return;
    wasQuiet.current = quiet;
    setShush(quiet);
    if (!quiet) return;
    const timer = setTimeout(() => setShush(false), 2200);
    return () => clearTimeout(timer);
  }, [quiet]);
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
  useEffect(() => {
    if (arriving === undefined) return;
    if (hidden || panel || summon !== arriving) {
      arrive(undefined);
      return;
    }
    const timeout = setTimeout(() => {
      arrive(undefined);
      open('detail');
    }, 950);
    return () => clearTimeout(timeout);
  }, [arriving, hidden, panel, summon, focus]);
  function close() {
    arrive(undefined);
    open(undefined);
    dress(undefined);
  }
  function go(index: number, p = 0) {
    close();
    if (index !== room) play('travel');
    visit(index);
    flip(p);
    beam(undefined);
    track(undefined);
    refocus((n) => n + 1);
  }
  function choose(friend: Friend, fromSearch = false) {
    if (session.remaining(friend.id)) return;
    const target = locate(all, friend, room);
    go(target.room, target.page);
    play('arrive');
    beam(friend.id);
    select(friend.id);
    if (fromSearch && !still) arrive(friend.id);
    else open('detail');
    if (!still && !quiet) void Haptics.selectionAsync().catch(() => {});
  }
  function saveResident(friend: Friend) {
    const next = [...all, friend];
    update(next);
    go(friend.space, locate(next, friend, friend.space).page);
    beam(friend.id);
    say('Welcome to the neighborhood!');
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
    play('drop');
    if (session.remaining(friend.id)) return;
    if (d) {
      transfer(friend, neighbor(room, d, rooms.length), arrival(d));
      return;
    }
    if (summon === friend.id) beam(undefined);
    place((old) => ({ ...old, [room]: { ...old[room], [friend.id]: p } }));
  }
  function run() {
    play('back');
    close();
    beam(undefined);
    block((old) => ({ ...old, [f.id]: session.remaining(f.id) }));
    say('Three misses! I’ll be back in 60 seconds.');
  }
  const next = (d: Direction) => rooms[neighbor(room, d, rooms.length)]!.name;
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
          claimed={claimed}
          onVisitor={(sprite) => {
            assign(sprite);
            open('visitor');
          }}
          blocked={blocked}
          paused={!!panel || hidden}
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
          <View>
            <Button label="Pip’s guide and settings" onPress={() => open('help')}>
              {quiet ? <Image source={quietPip} style={{ width: 42, height: 42 }} /> : <Pip size={42} />}
            </Button>
            {shush && quiet && !panel && (
              <View pointerEvents="none" style={{ position: 'absolute', left: -8, top: 49 }}>
                <Speech text="Shhh…" width={68} />
              </View>
            )}
          </View>
          <Pressable
            accessibilityLabel={'Change space, ' + space.name}
            accessibilityRole="button"
            onPress={() => open('spaces')}
            style={[ui.button, ui.row, { paddingHorizontal: 12, flexShrink: 1, backgroundColor: theme.tint }]}
          >
            <Text
              style={[ui.title, { fontSize: space.name.length > 11 ? 16 : 21, flexShrink: 1, textAlign: 'center' }]}
              numberOfLines={2}
            >
              {space.name}
            </Text>
            <TownIcon name="down" size={17} color={ink} />
          </Pressable>
          <View style={[ui.row, { gap: 6 }]}>
            <MoonButton />
            <Button label="Lock Harpoc" icon="lock" onPress={lock} />
          </View>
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
              Tap someone to add a login or note.
            </Text>
          )}
          <View style={[ui.row, { gap: 20 }]}>
            <Button label="All spaces" icon="layers" onPress={() => open('spaces')} />
            <Button
              label="Search all residents"
              icon="find"
              big
              tint={honey}
              onPress={() => open('search')}
            />
            <Button
              label="Add login"
              icon="add"
              onPress={() => {
                assign(undefined);
                open('add');
              }}
            />
          </View>
        </View>
      </View>
      {panel && (
        <Sheet key={panel} title={panel === 'detail' ? f.name : titles[panel]} close={close}>
          {panel === 'search' && (
            <Lookup all={all} rooms={rooms} blocked={blocked} choose={(friend) => choose(friend, true)} />
          )}
          {panel === 'detail' && (
            <Details
              friend={f}
              session={session}
              run={run}
              move={() => open('move')}
              badge={() => {
                setMarker(f.marker);
                setBadge(f.badge);
                setHead(f.head);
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
                marker={marker}
                choose={setMarker}
                set={setBadge}
                head={head}
                setHead={setHead}
              />
              <Button
                label="Save badge"
                icon="done"
                disabled={!badge.trim()}
                tint={mint}
                onPress={() => {
                  replace({ ...f, badge, marker, head });
                  close();
                }}
              />
            </>
          )}
          {panel === 'memory' && (
            <WriteNote
              ordinal={all.filter((person) => person.note).length + 1}
              session={session}
              id={all.length}
              sprite={visitor ?? 1200 + all.length}
              room={room}
              save={saveResident}
            />
          )}
          {panel === 'visitor' && (
            <>
              <Text style={ui.name}>What would you like this resident to look after?</Text>
              <Button label="Create a login" icon="lock" tint={honey} onPress={() => open('add')}>
                <Text style={[ui.name, { paddingBottom: 4 }]}>A login</Text>
              </Button>
              <Button label="Write a note" icon="edit" onPress={() => open('memory')}>
                <Text style={[ui.name, { paddingBottom: 4 }]}>A private note</Text>
              </Button>
            </>
          )}
          {panel === 'add' && (
            <AddLogin
              session={session}
              rooms={rooms}
              initial={room}
              initialSprite={visitor}
              id={all.length}
              save={saveResident}
              onNote={() => open('memory')}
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
                <Text style={[ui.sub, ui.fill]}>Everyday shows all residents.</Text>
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
              <QuietSettings />
              <AutofillSettings />
              {switchMethod && (
                <>
                  <Text style={ui.name}>Unlock Harpoc</Text>
                  <View style={ui.row}>
                    {(['symbols', 'biometrics'] as const).map((option) => (
                      <Pressable
                        key={option}
                        accessibilityRole="button"
                        accessibilityState={{ selected: method === option }}
                        accessibilityLabel={
                          option === 'symbols'
                            ? method === option
                              ? 'Change symbol code'
                              : 'Use symbols'
                            : 'Use biometrics'
                        }
                        onPress={() => switchMethod(option)}
                        style={[
                          ui.button,
                          ui.row,
                          ui.fill,
                          { backgroundColor: method === option ? mint : '#FFF' },
                        ]}
                      >
                        <TownIcon
                          name={option === 'symbols' ? 'lock' : 'fingerprint'}
                          size={20}
                          color={ink}
                        />
                        <Text style={ui.sub}>{option === 'symbols' ? 'Symbols' : 'Biometrics'}</Text>
                        {method === option && <TownIcon name="done" size={16} color={ink} />}
                      </Pressable>
                    ))}
                  </View>
                  <Text style={ui.sub}>
                    {method === 'symbols'
                      ? 'Enter your passcode, then your symbols.'
                      : method === 'device'
                        ? 'Use your four digits.'
                        : 'Biometric unlock is on.'}
                  </Text>
                  {method !== 'device' && (
                    <Button onPress={() => switchMethod('device')} label="Use passcode only">
                      <Text style={ui.sub}>Use passcode only</Text>
                    </Button>
                  )}
                </>
              )}
              <Pressable
                accessibilityRole="switch"
                accessibilityLabel="Sound effects"
                accessibilityState={{ checked: audible }}
                style={[
                  ui.row,
                  ui.button,
                  { backgroundColor: audible ? mint : undefined, paddingHorizontal: 14 },
                ]}
                onPress={() => {
                  setSounds(!audible);
                  changeAudio(!audible);
                }}
              >
                <Text style={ui.title}>♫</Text>
                <Text style={[ui.fill, ui.name]}>Sound effects</Text>
                <Text style={ui.sub}>{quiet && audible ? 'Muted by moon' : audible ? 'On' : 'Off'}</Text>
              </Pressable>
              <View style={[ui.row, { justifyContent: 'space-between' }]}>
                <Text style={ui.name}>Lighting</Text>
                <Text style={ui.sub}>Automatic · {local}</Text>
              </View>
              <Text style={ui.sub}>Follows your phone clock. Tap to preview for 18 seconds.</Text>
              <View style={[ui.row, { gap: 5 }]}>
                {(['morning', 'afternoon', 'sunset', 'evening'] as const).map((period, i) => (
                  <Pressable
                    key={period}
                    accessibilityRole="button"
                    accessibilityLabel={'Preview ' + period}
                    accessibilityState={{ selected: phase === period }}
                    onPress={() => {
                      close();
                      preview(period === local ? undefined : period);
                    }}
                    style={[
                      ui.button,
                      ui.fill,
                      {
                        backgroundColor: ['#FFEBB5', '#AEE4F5', '#FFA97F', '#344373'][i],
                        borderColor: phase === period ? ink : '#C6B596',
                        borderWidth: phase === period ? 2.5 : 1,
                      },
                    ]}
                  >
                    <Text style={[ui.sub, { fontSize: 12, color: i === 3 ? '#FFF8D8' : ink }]}>
                      {['Morning', 'Afternoon', 'Sunset', 'Evening'][i]}
                    </Text>
                  </Pressable>
                ))}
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
              <View style={ui.row}>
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
