import { useQuiet, MoonButton, QuietSettings, quietPip } from './QuietHours';
import { usePreview, useDaylight } from './Lighting';
import { soundsEnabled, setSounds, play } from './audio';
import { GamePress as Pressable } from './Sakuga';
import { useContext, useEffect, useState, useRef } from 'react';
import { Alert, AppState, BackHandler, Image, View, Text, useWindowDimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { type Direction, type Vector2 } from '../../contracts/world';
import { type Appearance } from '../../contracts/appearance';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import type { LockSetting } from '../demo/symbolLock';
import { maxNewResidents, type DemoSession } from '../demo/session';
import { CreditsModal } from '../credits/CreditsModal';
import { TownIcon } from '../../ui/TownIcon';
import { Pip, Speech } from './Speech';
import { PocketWorld } from './PocketWorld';
import { WriteNote, AddLogin, BadgePicker, Details, Lookup, MakeSpace, Sheet, SpaceGrid } from './Forms';
import { appearance, pack } from './Art';
import { Still, Button, Field, ui, honey, mint, ink } from './kit';
import { capacity, type Friend, locate, members, neighbor, templates } from './model';
import { arrival } from './geography';
import { clearRemovedImages } from './badgeLibrary';
import { AutofillSettings } from '../demo/AutofillControls';
import { DepartureLine, ExitPicker, ExitWarning } from './Exits';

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
  populate: 'New characters',
  rename: 'Rename space',
  exit: 'Send characters out',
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
export function Home({ method, switchMethod, session, lock, hidden }: Props) {
  const still = useContext(Still);
  useEffect(() => {
    if (session.active) clearRemovedImages(session.friends.flatMap(({ badge, head }) => [badge, head]));
  }, [session]);
  const { active: quiet } = useQuiet();
  const wasQuiet = useRef(quiet);
  const { local, show: preview } = usePreview();
  const phase = useDaylight();
  useEffect(() => () => preview(undefined), [preview]);
  const { width, height } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const [all, update] = useState(() => session.friends);
  const [rooms, change] = useState(() => session.rooms);
  const [room, visit] = useState(0);
  const [page, flip] = useState(0);
  const [visitor, assign] = useState<Friend>();
  const [arriving, arrive] = useState<number>();
  const [quantity, setQuantity] = useState('3');
  const [roomName, setRoomName] = useState('');
  const [exitRequest, requestExit] = useState<{ ids: number[]; all: boolean }>();
  const [departing, depart] = useState<Friend[]>();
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
  const [blocked, block] = useState<Record<number, number>>(() =>
    Object.fromEntries(session.friends.map((friend) => [friend.id, session.remaining(friend.id)]).filter(([, seconds]) => seconds)),
  );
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
  const canAdd = /^\d+$/.test(quantity) && Number(quantity) >= 1 && Number(quantity) <= maxNewResidents;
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
      if (exitRequest) requestExit(undefined);
      else if (departing) depart(undefined);
      else if (panel) close();
      else lock();
      return true;
    });
    return () => sub.remove();
  });
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        requestExit(undefined);
        depart(undefined);
      }
      if (session.persistent && state !== 'active') {
        open(undefined);
        dress(undefined);
        arrive(undefined);
        assign(undefined);
      }
    });
    return () => subscription.remove();
  }, [session]);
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
    assign(undefined);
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
    if (friend.empty) {
      assign(friend);
      open('visitor');
      return;
    }
    if (fromSearch && !still) arrive(friend.id);
    else open('detail');
    if (!still && !quiet) void Haptics.selectionAsync().catch(() => {});
  }
  function saveResident(friend: Friend) {
    const next = session.friends;
    update(next);
    go(friend.space, locate(next, friend, friend.space).page);
    beam(friend.id);
    select(friend.id);
    if (session.persistent) open('detail');
    else say('Welcome to the neighborhood!');
  }
  function replace(friend: Friend) {
    if (!session.replaceFriend(friend)) {
      if (!session.active) lock();
      else Alert.alert('Couldn’t save changes', 'Please try again.');
      return false;
    }
    update(session.friends);
    return true;
  }
  function remove(ids: number[]) {
    if (!session.deleteResidents(ids)) {
      if (!session.active) lock();
      else Alert.alert('Couldn’t delete these characters', 'Please try again.');
      return;
    }
    const next = session.friends;
    update(next);
    track(undefined);
    go(room, Math.min(page, Math.max(0, Math.ceil(members(next, room).length / capacity) - 1)));
    say(ids.length === 1 ? 'One character left.' : `${ids.length} characters left.`);
    place((old) => ({ ...old, [room]: Object.fromEntries(Object.entries(old[room] ?? {})
      .filter(([id]) => !ids.includes(Number(id)))) }));
    block((old) => Object.fromEntries(Object.entries(old).filter(([id]) => !ids.includes(Number(id)))));
  }
  function askExit(ids: number[], allInRoom = false) {
    if (!ids.length) return;
    requestExit({ ids, all: allInRoom });
  }
  function startExit() {
    if (!exitRequest || !session.active) return;
    const selected = list.filter((person) => exitRequest.ids.includes(person.id));
    if (!selected.length) return;
    requestExit(undefined);
    close();
    beam(undefined);
    if (still) remove(selected.map((person) => person.id));
    else depart(selected);
  }
  function finishExit() {
    if (!departing) return;
    const ids = departing.map((person) => person.id);
    depart(undefined);
    remove(ids);
  }
  function populate() {
    if (!canAdd || !session.addEmptyResidents(room, Number(quantity))) {
      if (!session.active) lock();
      else Alert.alert('Couldn’t add characters', 'Please try again.');
      return;
    }
    update(session.friends);
    go(room, Math.floor((members(session.friends, room).length - 1) / capacity));
    say(`${quantity} new ${Number(quantity) === 1 ? 'friend' : 'friends'} joined!`);
  }
  function rename() {
    if (!session.renameRoom(room, roomName)) {
      if (!session.active) lock();
      else Alert.alert('Couldn’t rename this space', 'Use a unique name and try again.');
      return;
    }
    change(session.rooms);
    close();
  }
  function deleteSpace() {
    if (room === 0) return;
    Alert.alert(`Delete ${space.name}?`,
      `All characters in this space, including their saved logins and notes, will move to ${rooms[0]!.name}. The template will still be available.`,
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete space', style: 'destructive', onPress: () => {
        if (!session.deleteRoom(room)) {
          if (!session.active) lock();
          else Alert.alert('Couldn’t delete this space', 'Please try again.');
          return;
        }
        change(session.rooms);
        update(session.friends);
        place({});
        zoom.current = 0.82;
        enter.current = undefined;
        go(0);
        say('Your characters have returned home.');
      }}]);
  }
  function transfer(friend: Friend, dest: number, p?: Vector2) {
    if (session.remaining(friend.id)) return;
    const moved = { ...friend, space: dest };
    if (!replace(moved)) return;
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
  const next = (d: Direction) => {
    const dest = neighbor(room, d, rooms.length);
    return dest === room ? '' : rooms[dest]!.name;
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
          if (replace({ ...f, look: draft })) close();
        }}
      />
    );
  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: '#A8ECDF' }}>
      <View
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden={!!panel || !!exitRequest || !!departing}
        importantForAccessibility={panel || exitRequest || departing ? 'no-hide-descendants' : 'auto'}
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
          onExit={(friend) => askExit([friend.id])}
          blocked={blocked}
          paused={!!panel || hidden || !!exitRequest || !!departing}
          canTravel={rooms.length > 1}
          summon={summon}
          follow={follow}
          onSearch={() => open('search')}
          onGo={(d) => {
            const dest = neighbor(room, d, rooms.length);
            if (dest !== room) go(dest);
          }}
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
          {pages > 8 ? (
            <View style={[ui.row, { backgroundColor: '#FFF9E8', borderRadius: 17, padding: 4 }]}>
              <Button label="Previous page" icon="previous" disabled={page === 0} onPress={() => go(room, page - 1)} />
              <Text style={ui.name}>{page + 1} / {pages}</Text>
              <Button label="Next page" icon="next" disabled={page === pages - 1} onPress={() => go(room, page + 1)} />
            </View>
          ) : pages > 1 && (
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
              Add characters or a login to your space.
            </Text>
          )}
          <View style={[ui.row, { gap: 12 }]}>
            <Button label="All spaces" icon="layers" onPress={() => open('spaces')} />
            <Button label="Add characters" icon="skin" tint={mint} onPress={() => { setQuantity('3'); open('populate'); }}>
              <Text style={[ui.sub, { fontSize: 11 }]}>People</Text>
            </Button>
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
            <Button label="Exit characters" icon="outside" tint="#FFB7AD" disabled={!list.length} onPress={() => open('exit')}>
              <Text style={[ui.sub, { fontSize: 11 }]}>Exit</Text>
            </Button>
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
              remove={() => remove([f.id])}
              lock={lock}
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
                  if (replace({ ...f, sprite: (f.sprite + 1) % 6 })) close();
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
                  if (replace({ ...f, badge, marker, head })) close();
                }}
              />
            </>
          )}
          {panel === 'memory' && (
            <WriteNote
              ordinal={all.filter((person) => person.note).length + 1}
              session={session}
              id={visitor?.id ?? session.nextResidentId}
              sprite={visitor?.sprite ?? 1200 + session.nextResidentId}
              initialFriend={visitor}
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
              <View style={ui.row}>
                <Button label="Change appearance" icon="outfit" onPress={() => {
                  if (pack) { dress(f.look ?? appearance(f.sprite)); open('outfit'); }
                }} />
                <Button label="Move to space" icon="layers" onPress={() => open('move')} />
                <Button label="Exit this character" icon="outside" tint="#FFB7AD" onPress={() => askExit([f.id])} />
              </View>
            </>
          )}
          {panel === 'add' && (
            <AddLogin
              session={session}
              rooms={rooms}
              initial={room}
              initialSprite={visitor?.sprite}
              initialFriend={visitor}
              id={visitor?.id ?? session.nextResidentId}
              save={saveResident}
              onNote={() => open('memory')}
            />
          )}
          {panel === 'spaces' && (
            <>
              <View style={ui.row}>
                <Button
                  icon="edit"
                  label="Rename current space"
                  onPress={() => {
                    setRoomName(space.name);
                    open('rename');
                  }}
                />
                <Text style={[ui.sub, ui.fill]}>{space.name}</Text>
                <Button label="Create space" icon="add" tint={mint} onPress={() => open('create')} />
              </View>
              <SpaceGrid list={rooms} selected={room} choose={(i) => go(i)} />
              {room !== 0 && <Button label="Delete current space" tint="#FFB7AD" onPress={deleteSpace}>
                <Text style={ui.name}>Delete {space.name}</Text>
              </Button>}
            </>
          )}
          {panel === 'rename' && (
            <>
              <Field placeholder="Space name" maxLength={24} value={roomName} onChangeText={setRoomName} />
              <Button label="Save space name" icon="done" tint={mint} disabled={!roomName.trim()} onPress={rename}>
                <Text style={ui.name}>Save name</Text>
              </Button>
            </>
          )}
          {panel === 'populate' && (
            <>
              <Text style={ui.name}>How many friends should join {space.name}?</Text>
              <Text style={ui.sub}>Choose 1–{maxNewResidents} empty characters. Each gets a random outfit and face.</Text>
              <Field placeholder="Number of characters" keyboardType="number-pad" maxLength={3} value={quantity} onChangeText={setQuantity} />
              <Button label="Add characters" icon="done" tint={mint} disabled={!canAdd} onPress={populate}>
                <Text style={ui.name}>Add {canAdd ? quantity : ''} characters</Text>
              </Button>
            </>
          )}
          {panel === 'exit' && <ExitPicker friends={list} room={space.name} confirm={(ids) => askExit(ids, ids.length === list.length)} />}
          {panel === 'move' && <SpaceGrid list={rooms} selected={f.space} choose={(i) => transfer(f, i)} />}
          {panel === 'create' && (
            <MakeSpace
              rooms={rooms}
              save={(r) => {
                if (!session.createRoom(r)) {
                  if (!session.active) lock();
                  else Alert.alert('Couldn’t save this space', 'Please try again.');
                  return;
                }
                change(session.rooms);
                update(session.friends);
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
                Search by email, username or phone number to find every app that uses it. The glowing pad brings your pick to the
                center.
              </Text>
              <Text style={ui.sub}>
                Pinch to zoom. Pan past an edge and hold to travel. Lift or pull back to cancel. Bring two
                residents together to chat.
              </Text>
              <Text style={ui.sub}>Drag a character onto the red Exit sign to delete it, or use Exit to select several.</Text>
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
              <Button label="Credits" icon="info" onPress={() => credit(true)} />
            </>
          )}
        </Sheet>
      )}
      {exitRequest && <ExitWarning friends={list.filter((friend) => exitRequest.ids.includes(friend.id))} room={space.name}
        all={exitRequest.all} cancel={() => requestExit(undefined)} confirm={startExit} />}
      {departing && <DepartureLine friends={departing} finish={finishExit} cancel={() => depart(undefined)} />}
      <CreditsModal visible={credits} onClose={() => credit(false)} reduceMotion={still} />
    </View>
  );
}
