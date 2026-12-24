import { useQuiet, MoonButton, quietPip } from './QuietHours';
import { play } from './audio';
import { GamePress as Pressable } from './Sakuga';
import { useCallback, useContext, useEffect, useState, useRef } from 'react';
import { AppState, BackHandler, Image, View, Text, useWindowDimensions, StyleSheet } from 'react-native';
import { Alert } from './Ask';
import Animated, { FadeInDown, FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { words } from '../../copy';
import { type Direction, type Vector2 } from '../../contracts/world';
import { type Appearance } from '../../contracts/appearance';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import type { LockSetting } from '../demo/symbolLock';
import { phoneTools } from '../demo/autofill';
import { maxNewResidents, type DemoSession } from '../demo/session';
import { CreditsModal } from '../credits/CreditsModal';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { Pip, Speech } from './Speech';
import { PipSays, PipHead } from './PipSays';
import { PipActor, type Act } from './PipActor';
import { PocketWorld } from './PocketWorld';
import { BadgePicker, MakeSpace, SpaceGrid } from './Forms';
import { AddLogin, Details, WriteNote } from './Login';
import { MyLogins, RecentlyDeleted } from './MyLogins';
import { Backup, needsBackup } from './Backup';
import { Settings } from './Settings';
import { readSetup, readyToFill } from './FillSetup';
import { Sheet } from './Sheet';
import { appearance, pack, residentPortrait } from './Art';
import { Still, Button, Field, Tile, Wide, ui, honey, mint, ink, cream } from './kit';
import { guessBadge, placeToBuild, plainKey } from './guess';
import { capacity, type Friend, locate, members, neighbor, templates, wardrobe } from './model';
import { arrival } from './geography';
import { clearRemovedImages } from './badgeLibrary';
import { DepartureLine, ExitPicker, ExitWarning } from './Exits';
import { choose as remember, chosen } from './prefs';

// Which character holds what stays in the unlocked session, never in saved preferences.
const titles = {
  logins: 'My logins',
  memory: 'New note',
  add: 'New login',
  spaces: 'Places',
  create: 'New place',
  move: 'Move to…',
  help: 'Settings',
  detail: 'Login',
  badge: 'Pick an icon',
  visitor: 'Hello there!',
  outfit: 'Clothes',
  populate: 'More characters',
  rename: 'Rename this place',
  exit: 'Choose who to delete',
  bin: 'Recently deleted',
};
type Panel = keyof typeof titles;
type Props = {
  method: LockSetting;
  switchMethod?: (method: LockSetting) => void;
  session: DemoSession;
  lock: () => void;
  town: () => void;
  hidden: boolean;
  calm: boolean;
  setCalm: (calm: boolean) => void;
  tour: () => void;
};
export function Home({ method, switchMethod, session, lock, hidden, calm, setCalm, tour }: Props) {
  const still = useContext(Still);
  useEffect(() => {
    // Recently deleted logins still need their pictures.
    if (session.active) clearRemovedImages([...session.friends, ...session.deleted].flatMap(({ badge, head }) => [badge, head]));
  }, [session]);
  const { active: quiet } = useQuiet();
  const wasQuiet = useRef(quiet);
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
  const [toast, setToast] = useState<{ text: string; key: number; act?: Act; button?: { label: string; go: () => void } }>();
  const serial = useRef(0);
  const say = useCallback((text: string, act?: Act, button?: { label: string; go: () => void }) =>
    setToast({ text, button, act, key: ++serial.current }), []);
  const [searching, seek] = useState(false);
  const [settingsAt, openSettingsAt] = useState<'fill'>();
  const [skipped, skip] = useState(() => chosen('first-steps-done'));
  const [, recheck] = useState(0);
  // Something typed that closing would lose.
  const typed = useRef(false);
  const touched = useCallback((value: boolean) => { typed.current = value; }, []);
  const [blocked, block] = useState<Record<number, number>>(() =>
    Object.fromEntries(session.friends.map((friend) => [friend.id, session.remaining(friend.id)]).filter(([, seconds]) => seconds)),
  );
  const [shush, setShush] = useState(false);
  useEffect(() => {
    if (quiet === wasQuiet.current) return;
    wasQuiet.current = quiet;
    setShush(quiet);
    if (!quiet) return;
    const timer = setTimeout(() => setShush(false), 2200);
    return () => clearTimeout(timer);
  }, [quiet]);
  const [showBadges, setBadges] = useState(() => !chosen('hide-resident-badges'));
  function toggleBadges() {
    setBadges(!showBadges);
    remember('hide-resident-badges', showBadges);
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
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), toast.button ? 8000 : 3100);
    return () => clearTimeout(timer);
  }, [toast]);
  // Little portraits, so logins are easy to recognise on sign-in screens.
  const redraw = useCallback(async (ids?: number[]) => {
    if (!session.fillAvailable) return;
    // Logins saved from another app arrive with a plain key. Give them a fitting icon.
    const plain = session.friends.filter(({ id, badge, name, empty, note }) => !empty && !note && badge === plainKey &&
      !session.fillsIn(id)?.portrait && guessBadge(name) !== plainKey);
    if (plain.length) {
      for (const friend of plain) session.replaceFriend({ ...friend, badge: guessBadge(friend.name) });
      update(session.friends);
    }
    const portraits = new Map<number, string>();
    for (const friend of session.friends) {
      if (friend.empty || friend.note || (ids ? !ids.includes(friend.id) : !!session.fillsIn(friend.id)?.portrait)) continue;
      portraits.set(friend.id, await residentPortrait(friend).catch(() => ''));
    }
    if (portraits.size) session.setPortraits(portraits);
  }, [session]);
  useEffect(() => {
    const timer = setTimeout(() => void redraw(), 1500);
    return () => clearTimeout(timer);
  }, [redraw]);
  useEffect(() => {
    if (hidden) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (exitRequest) requestExit(undefined);
      else if (departing) depart(undefined);
      else if (panel) leave();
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
      // What someone was typing waits behind the cover. A sign-in screen may have saved something meanwhile.
      if (state === 'active') {
        if (session.refresh()) {
          update(session.friends);
          change(session.rooms);
          void redraw();
        }
        recheck((n) => n + 1);
      }
    });
    return () => subscription.remove();
  }, [session, redraw]);
  useEffect(() => {
    if (panel || summon === undefined || hidden) return;
    const release = setTimeout(() => {
      // Step off the circle, each to their own side, so nobody lands on top of someone else.
      const turn = (summon * 2.4) % (Math.PI * 2);
      place((old) => ({ ...old, [room]: { ...old[room], [summon]: { x: 0.5 + Math.cos(turn) * 0.085, y: 0.52 + Math.sin(turn) * 0.05 } } }));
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
  function leave() {
    if (!typed.current) return close();
    Alert.alert(words.leaveTitle, words.leaveBody, [
      { text: 'Stay', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: close },
    ]);
  }
  function close() {
    typed.current = false;
    seek(false);
    openSettingsAt(undefined);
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
    play('save');
    if (!still && !quiet) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // A bank with no Downtown yet? Pip offers to build it, so the town grows with its people.
    const theme = friend.note || friend.space ? undefined : placeToBuild(friend.name, rooms);
    if (theme !== undefined)
      say(words.offerPlace(friend.name, templates[theme]!.name), 'letter', { label: 'Yes, build it!', go: () => build(friend, theme) });
    else say(words.saved(friend.name), 'letter');
    void redraw([friend.id]);
  }
  function build(friend: Friend, theme: number) {
    const { name } = templates[theme]!;
    const dest = session.rooms.length;
    if (!session.createRoom({ name, theme })) {
      if (!session.active) lock();
      else Alert.alert('Not saved', words.notSaved);
      return;
    }
    change(session.rooms);
    update(session.friends);
    // They may have been changed or deleted while the question was up.
    const mover = session.friends.find(({ id }) => id === friend.id);
    if (mover && !session.replaceFriend({ ...mover, space: dest })) return Alert.alert('Not saved', words.notSaved);
    const next = session.friends;
    update(next);
    go(dest, mover ? locate(next, { ...mover, space: dest }, dest).page : 0);
    if (mover) beam(mover.id);
    play('save');
    say(mover ? words.builtPlace(mover.name, name) : `${name} is ready!`, 'cheer');
  }
  function replace(friend: Friend) {
    if (!session.replaceFriend(friend)) {
      if (!session.active) lock();
      else Alert.alert('Not saved', words.notSaved);
      return false;
    }
    update(session.friends);
    void redraw([friend.id]);
    return true;
  }
  function remove(ids: number[]) {
    if (!session.deleteResidents(ids)) {
      if (!session.active) lock();
      else Alert.alert('Not deleted', words.notSaved);
      return;
    }
    const kept = session.persistent ? all.filter((friend) => ids.includes(friend.id) && !friend.empty) : [];
    const next = session.friends;
    update(next);
    track(undefined);
    go(room, Math.min(page, Math.max(0, Math.ceil(members(next, room).length / capacity) - 1)));
    if (kept.length) say(words.deleted(kept.length), undefined, { label: 'Undo', go: () => {
      if (session.restore(kept.map(({ id }) => id))) {
        update(session.friends);
        play('arrive');
        say(kept.length === 1 ? words.restored(kept[0]!.name) : 'Welcome back, everyone!', 'cheer');
      }
    } });
    else say(words.left(ids.length));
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
      else Alert.alert('Not saved', words.notSaved);
      return;
    }
    update(session.friends);
    go(room, Math.floor((members(session.friends, room).length - 1) / capacity));
    play('arrive');
    say(Number(quantity) === 1 ? 'Someone new moved in!' : `${quantity} new characters moved in!`, 'hello');
  }
  function rename() {
    if (!session.renameRoom(room, roomName)) {
      if (!session.active) lock();
      else Alert.alert('Try another name', 'You already have a place with that name.');
      return;
    }
    change(session.rooms);
    close();
  }
  function deleteSpace() {
    if (room === 0) return;
    Alert.alert(`Delete ${space.name}?`,
      `Nobody gets lost. Everyone here, with their logins and notes, moves to ${rooms[0]!.name}.`,
      [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete place', style: 'destructive', onPress: () => {
        if (!session.deleteRoom(room)) {
          if (!session.active) lock();
          else Alert.alert('Not deleted', words.notSaved);
          return;
        }
        change(session.rooms);
        update(session.friends);
        place({});
        zoom.current = 0.82;
        enter.current = undefined;
        go(0);
        say(`Everyone moved to ${rooms[0]!.name}.`);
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
    say(`${friend.name} moved to ${rooms[dest]!.name}.`);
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
    say(words.resting, 'oops');
  }
  function copy(friend: Friend) {
    const result = session.reveal(friend.id);
    if (result.status !== 'visible') return choose(friend);
    const ok = phoneTools()?.copyText(result.value, true);
    play(ok ? 'copy' : 'oops');
    say(ok ? words.passwordCopied : words.copyFailed, ok ? 'mobile' : 'oops');
  }
  function openLogins(find = false) {
    seek(find);
    open('logins');
  }
  function openAdd(friend?: Friend) {
    assign(friend);
    open('add');
  }
  const next = (d: Direction) => {
    const dest = neighbor(room, d, rooms.length);
    return dest === room ? '' : rooms[dest]!.name;
  };
  const logins = all.filter((friend) => !friend.empty).length;
  // One gentle next step at a time, never a wall of setup.
  const step = skipped || !session.persistent || panel || summon !== undefined || quiet ? undefined
    : !logins ? { text: 'Let’s move your first login in. It takes a minute!', action: 'Add a login', go: () => openAdd(), last: false }
      : !readyToFill(readSetup()) ? { text: 'Want me to type your passwords for you in apps and websites?', action: 'Show me how',
        go: () => { openSettingsAt('fill'); open('help'); }, last: true }
        : needsBackup(session, logins) ? { text: 'You’re collecting quite a crowd! Shall we make a backup?', action: 'Back up',
          go: () => open('help'), last: false } : undefined;
  const parent = panel && backTo[panel];
  const previous = parent === 'detail' && f?.empty ? 'visitor' : parent;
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
      {/* Not collapsable: otherwise hiding the town from screen readers moves it to a new container,
          and every drawing in it goes blank for a moment. */}
      <View
        collapsable={false}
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
          onSearch={() => openLogins(true)}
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
            <Button label="Settings" onPress={() => open('help')}>
              {quiet ? <Image source={quietPip} style={{ width: 42, height: 42 }} /> : <Pip size={42} />}
            </Button>
            {shush && quiet && !panel && (
              <View pointerEvents="none" style={{ position: 'absolute', left: -8, top: 49 }}>
                <Speech text="Shhh…" width={68} />
              </View>
            )}
          </View>
          <Pressable
            accessibilityLabel={'Places. You’re in ' + space.name}
            accessibilityRole="button"
            onPress={() => open('spaces')}
            style={[ui.button, ui.row, { paddingHorizontal: 12, flexShrink: 1, backgroundColor: theme.tint }]}
          >
            <Text
              style={[ui.title, { fontSize: 21, flexShrink: 1, textAlign: 'center' }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.62}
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
          {step && (
            <View style={{ width: '100%', maxWidth: 430 }}>
              <PipSays float size={66} text={step.text}>
                <View style={[ui.row, { gap: 7 }]}>
                  <View style={ui.fill}><Wide label={step.action} tint={honey} onPress={step.go} /></View>
                  <Wide plain label="Later" onPress={() => { if (step.last) remember('first-steps-done', true); skip(true); }} />
                </View>
              </PipSays>
            </View>
          )}
          <View style={{ width: '100%', maxWidth: 430, gap: 8, padding: 8, borderRadius: 26, borderWidth: 2.5, borderBottomWidth: 6, borderColor: ink, backgroundColor: cream }}>
            <Pressable accessibilityRole="search" accessibilityLabel="Find a login" onPress={() => openLogins(true)}
              style={[ui.field, ui.row, { minHeight: 48, borderRadius: 17 }]}>
              <TownIcon name="find" size={20} color="#735949" />
              <Text style={[ui.name, { color: '#735949' }]}>Find a login</Text>
            </Pressable>
            <View style={[ui.row, { gap: 6 }]}>
              <Tab icon="home" label="Town" on onPress={() => refocus((n) => n + 1)} />
              <Tab icon="list" label="My logins" onPress={() => openLogins()} />
              <Tab icon="add" label="Add" tint={honey} onPress={() => openAdd()} />
            </View>
          </View>
        </View>
      </View>
      {panel && (
        <Sheet page={panel} title={panel === 'detail' ? f.name : titles[panel]} close={leave} back={previous && (() => { typed.current = false; open(previous); })}>
          {panel === 'logins' && (
            <MyLogins all={all} rooms={rooms} blocked={blocked} session={session} focus={searching} choose={choose} copy={copy}
              add={() => openAdd()} select={() => open('exit')} bin={() => open('bin')} />
          )}
          {panel === 'bin' && (
            <RecentlyDeleted session={session} changed={() => session.active ? update(session.friends) : lock()} restored={(friend) => {
              const next = session.friends;
              update(next);
              go(friend.space, locate(next, friend, friend.space).page);
              beam(friend.id);
              play('arrive');
              say(words.restored(friend.name), 'cheer');
            }} />
          )}
          {panel === 'detail' && (
            <Details
              friend={f}
              session={session}
              remove={() => askExit([f.id])}
              lock={lock}
              run={run}
              changed={(message) => { update(session.friends); play('save'); say(message); }}
              copied={say}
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
                } else if (replace({ ...f, sprite: (f.sprite + 1) % 6 })) close();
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
              <Wide label="Use this icon" icon="done" tint={mint} disabled={!badge.trim()} onPress={() => {
                if (replace({ ...f, badge, marker, head })) { play('save'); close(); }
              }} />
            </>
          )}
          {(panel === 'add' || panel === 'memory' || panel === 'populate' || panel === 'create') && (
            <AddTabs on={panel} go={(next) => { typed.current = false; open(next); }} only={!!visitor} />
          )}
          {panel === 'memory' && (
            <WriteNote
              touched={touched}
              ordinal={all.filter((person) => person.note).length + 1}
              session={session}
              id={visitor?.id ?? session.nextResidentId}
              sprite={visitor?.sprite ?? wardrobe + 1200 + session.nextResidentId}
              initialFriend={visitor}
              room={room}
              save={saveResident}
            />
          )}
          {panel === 'visitor' && (
            <>
              <PipSays text="This one’s free! What should they look after for you?" />
              <Wide label="A login" icon="lock" tint={honey} onPress={() => open('add')} />
              <Wide label="A private note" icon="edit" onPress={() => open('memory')} />
              <View style={[ui.row, { gap: 8 }]}>
                <Tile icon="outfit" label="Clothes" onPress={() => {
                  if (pack) { dress(f.look ?? appearance(f.sprite)); open('outfit'); }
                }} />
                <Tile icon="map" label="Move" onPress={() => open('move')} />
                <Tile icon="bin" label="Delete" tint="#FFE3DD" onPress={() => askExit([f.id])} />
              </View>
            </>
          )}
          {panel === 'add' && (
            <AddLogin
              session={session}
              rooms={rooms}
              initial={room}
              all={all}
              sprite={wardrobe + 1200 + session.nextResidentId}
              touched={touched}
              initialFriend={visitor}
              id={visitor?.id ?? session.nextResidentId}
              save={saveResident}
            />
          )}
          {panel === 'spaces' && (
            <>
              <SpaceGrid list={rooms} selected={room} choose={(i) => go(i)} />
              <Wide icon="add" label="Build a new place" tint={mint} onPress={() => open('create')} />
              <View style={[ui.row, { gap: 8 }]}>
                <View style={ui.fill}><Wide icon="edit" label="Rename" onPress={() => { setRoomName(space.name); open('rename'); }} /></View>
                {room !== 0 && <View style={ui.fill}><Wide icon="bin" label="Delete" tint="#FFE3DD" onPress={deleteSpace} /></View>}
              </View>
            </>
          )}
          {panel === 'rename' && (
            <>
              <Field placeholder="Name of this place" maxLength={24} value={roomName} onChangeText={setRoomName} />
              <Wide label="Save name" icon="done" tint={mint} disabled={!roomName.trim()} onPress={rename} />
            </>
          )}
          {panel === 'populate' && (
            <>
              <PipSays text={`How many should move into ${space.name}? They’ll wait until you give them something to look after.`} />
              <Field placeholder={`1 to ${maxNewResidents}`} accessibilityLabel="How many characters" keyboardType="number-pad" maxLength={3} value={quantity} onChangeText={setQuantity} />
              <Wide label="Move them in" icon="done" tint={mint} disabled={!canAdd} onPress={populate} />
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
                  else Alert.alert('Not saved', words.notSaved);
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
              <Settings start={settingsAt} calm={calm} setCalm={setCalm} badges={showBadges} toggleBadges={toggleBadges} close={close}
                credits={() => credit(true)} tour={tour} safety={
                  <>
                    <Backup session={session} restored={() => {
                      update(session.friends);
                      change(session.rooms);
                      place({});
                      visit(0);
                      flip(0);
                      void redraw();
                    }} />
              {switchMethod && (
                <>
                  <Text style={ui.name}>Opening Harpoc</Text>
                  <View style={ui.row}>
                    {(['symbols', 'biometrics'] as const).map((option) => (
                      <Pressable
                        key={option}
                        accessibilityRole="button"
                        accessibilityState={{ selected: method === option }}
                        accessibilityLabel={
                          option === 'symbols'
                            ? method === option
                              ? 'Change my symbols'
                              : 'Use symbols'
                            : 'Use fingerprint or face'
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
                        <Text style={ui.sub}>{option === 'symbols' ? 'Symbols' : 'Fingerprint'}</Text>
                        {method === option && <TownIcon name="done" size={16} color={ink} />}
                      </Pressable>
                    ))}
                  </View>
                  <Text style={ui.sub}>
                    {method === 'symbols'
                      ? 'Enter your passcode, then your symbols.'
                      : method === 'device'
                        ? 'Use your four digits.'
                        : 'Your fingerprint or face opens Harpoc.'}
                  </Text>
                  {method !== 'device' && (
                    <Button onPress={() => switchMethod('device')} label="Use passcode only">
                      <Text style={ui.sub}>Use passcode only</Text>
                    </Button>
                  )}
                </>
              )}
                  </>
                } />
            </>
          )}
        </Sheet>
      )}
      {exitRequest && <ExitWarning friends={list.filter((friend) => exitRequest.ids.includes(friend.id))} room={space.name}
        all={exitRequest.all} cancel={() => requestExit(undefined)} confirm={startExit} />}
      {departing && <DepartureLine friends={departing} finish={finishExit} cancel={() => depart(undefined)} />}
      {toast && (
        <Animated.View
          key={toast.key}
          entering={still ? undefined : FadeInUp.springify().damping(14).stiffness(200)}
          exiting={still ? undefined : FadeOutUp.duration(160)}
          pointerEvents="box-none"
          style={{ position: 'absolute', top: safe.top + 68, left: 14, right: 14, alignItems: 'center', zIndex: 60 }}
        >
          <View accessibilityLiveRegion="polite" style={[ui.row, { gap: 6, maxWidth: 460, minHeight: 58, paddingLeft: 7, paddingRight: 14, borderRadius: 20,
            borderWidth: 2.5, borderBottomWidth: 5, borderColor: ink, backgroundColor: cream }]}>
            {/* For the happy moments all of Pip hops up, taller than the note itself. */}
            {toast.act ? (
              <View style={{ width: 74, height: 46 }}>
                <View style={{ position: 'absolute', left: -9, bottom: -6 }}><PipActor act={toast.act} then="guard" size={92} /></View>
              </View>
            ) : <PipHead size={46} beat={toast.text} />}
            {toast.act && toast.button ? (
              <View style={{ flexShrink: 1, paddingVertical: 9, gap: 7 }}>
                <Text style={[ui.name, { fontSize: 15 }]}>{toast.text}</Text>
                <Wide tint={honey} label={toast.button.label} onPress={toast.button.go} />
              </View>
            ) : (
              <>
                <Text style={[ui.name, { flexShrink: 1, fontSize: 15 }]}>{toast.text}</Text>
                {toast.button && <Wide plain label={toast.button.label} onPress={toast.button.go} />}
              </>
            )}
          </View>
        </Animated.View>
      )}
      <CreditsModal visible={credits} onClose={() => credit(false)} reduceMotion={still} />
    </View>
  );
}

// Where the back arrow leads. Everything else simply closes.
const backTo: Partial<Record<Panel, Panel>> = {
  bin: 'logins', exit: 'logins', badge: 'detail', move: 'detail', rename: 'spaces', create: 'spaces',
};

function Tab({ icon, label, on, tint, onPress }: { icon: TownGlyph; label: string; on?: boolean; tint?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress}
      style={[ui.center, ui.fill, { minHeight: 56, gap: 1, borderRadius: 17, borderWidth: tint ? 2 : 0, borderColor: ink,
        backgroundColor: tint ?? (on ? '#D9F5E8' : 'transparent') }]}>
      <TownIcon name={icon} size={23} color={ink} />
      <Text style={[ui.sub, { color: ink }]} maxFontSizeMultiplier={1.3}>{label}</Text>
    </Pressable>
  );
}

const kinds = [['add', 'lock', 'Login'], ['memory', 'edit', 'Note'], ['populate', 'skin', 'Characters'], ['create', 'map', 'Place']] as const;
function AddTabs({ on, go, only }: { on: Panel; go: (panel: Panel) => void; only: boolean }) {
  const still = useContext(Still);
  return (
    <Animated.View entering={still ? undefined : FadeInDown.duration(200)} style={[ui.row, { gap: 6 }]}>
      {kinds.slice(0, only ? 2 : 4).map(([panel, icon, label]) => (
        <Pressable key={panel} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on === panel }}
          onPress={() => { if (on !== panel) go(panel); }}
          style={[ui.center, ui.fill, { minHeight: 58, borderRadius: 15, borderWidth: on === panel ? 2 : 1,
            borderColor: on === panel ? ink : '#DCC8A7', backgroundColor: on === panel ? mint : '#FFFDF4' }]}>
          <TownIcon name={icon} size={20} color={ink} />
          <Text style={[ui.sub, { fontSize: 12, color: ink }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}
