import { useQuiet } from './QuietHours';
import { play } from './audio';
import { useCallback, useContext, useEffect, useState, useRef } from 'react';
import { AppState, View, useWindowDimensions, StyleSheet } from 'react-native';
import { Alert } from './Ask';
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
import { PipSays } from './PipSays';
import type { Act } from './PipActor';
import { Toast, type Notice } from './Toast';
import { AddTabs, BottomBar, isAddKind, Pager, TopBar } from './HomeBars';
import { LockChoice } from './LockChoice';
import { PocketWorld } from './PocketWorld';
import { BadgePicker } from './BadgePicker';
import { MakeSpace, SpaceGrid } from './Places';
import { AddLogin, Details, WriteNote } from './Login';
import { MyLogins, RecentlyDeleted } from './MyLogins';
import { Backup, needsBackup } from './Backup';
import { Settings } from './Settings';
import { readSetup, readyToFill } from './FillSetup';
import { Sheet } from './Sheet';
import { residentPortrait } from './Sprite';
import { appearance, pack } from './wardrobe';
import { Still, Field, Tile, Wide, ui, honey, mint } from './kit';
import { guessBadge, placeToBuild, plainKey } from './guess';
import { type Friend, locate, members, neighbor, pagesOf, templates, wardrobe } from './model';
import { arrival } from './geography';
import { clearRemovedImages } from './badgeLibrary';
import { DepartureLine, ExitPicker, ExitWarning } from './Exits';
import { choose as remember, chosen } from './prefs';
import { refused } from './refused';
import { AwayTime } from './AwayTime';
import { CheckUp } from './CheckUp';
import { TakeOut } from './TakeOut';
import { BringIn } from '../import/BringIn';
import { HowTo } from '../howto/HowTo';
import type { QuestionId, Show } from '../howto/questions';
import type { FirstStep } from './Guide';
import { useBack } from './hooks';

// Which character holds what stays in the unlocked session, never in saved preferences.
const titles = {
  logins: 'My logins',
  memory: 'New note',
  add: 'New login',
  spaces: 'Places',
  create: 'New place',
  move: 'Move to…',
  help: 'Settings',
  howto: 'How do I…?',
  bring: 'Bring passwords in',
  checkup: 'Password check-up',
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
  hidden: boolean;
  calm: boolean;
  setCalm: (calm: boolean) => void;
  tour: () => void;
  firstStep?: FirstStep;
};
export function Home({ method, switchMethod, session, lock, hidden, calm, setCalm, tour, firstStep }: Props) {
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
  const [panel, open] = useState<Panel | undefined>(() => firstStep === 'add' ? 'add' : firstStep === 'import' && session.persistent ? 'bring' :
    chosen('list-first') && session.friends.some((friend) => !friend.empty) ? 'logins' : undefined);
  const [selected, select] = useState(0);
  const [draft, dress] = useState<Appearance>();
  const [marker, setMarker] = useState<number>();
  const [badge, setBadge] = useState('');
  const [head, setHead] = useState<string>();
  const [credits, credit] = useState(false);
  const [toast, setToast] = useState<Notice & { key: number }>();
  const serial = useRef(0);
  const say = useCallback((text: string, act?: Act, button?: Notice['button']) =>
    setToast({ text, button, act, key: ++serial.current }), []);
  const [searching, seek] = useState(false);
  const [settingsAt, openSettingsAt] = useState<'fill' | 'safety' | 'look'>();
  const [asked, ask] = useState<QuestionId>();
  // How do I…? goes back to the panel it was opened from.
  const [helpFrom, helpedFrom] = useState<Panel>('help');
  const [skipped, skip] = useState(() => chosen('first-steps-done'));
  const [, recheck] = useState(0);
  // Something typed that closing would lose, or a password file still lying around.
  const typed = useRef<boolean | 'file'>(false);
  const touched = useCallback((value: boolean | 'file') => { typed.current = value; }, []);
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
  const shown = pagesOf(list);
  const pages = shown.length;
  const visible = shown[page] ?? [];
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
  useBack(() => {
    if (exitRequest) requestExit(undefined);
    else if (departing) depart(undefined);
    else if (goBack) goBack();
    else if (panel) leave();
    else lock();
  }, !hidden);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        requestExit(undefined);
        depart(undefined);
      }
      // What someone was typing waits behind the cover. A sign-in screen may have saved something meanwhile.
      if (state === 'active') {
        if (session.refresh()) {
          sync();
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
  function sync() {
    update(session.friends);
    change(session.rooms);
  }
  function leave() {
    if (!typed.current) return close();
    if (typed.current === 'file') return Alert.alert(words.fileTitle, words.fileBody, [
      { text: 'Go back', style: 'cancel' }, { text: 'Leave it there', style: 'destructive', onPress: close },
    ]);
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
  // Show someone who was just added, changed or brought back, standing on the circle.
  function present(friend: Friend) {
    const next = session.friends;
    update(next);
    go(friend.space, locate(next, friend).page);
    beam(friend.id);
  }
  function choose(friend: Friend, fromSearch = false) {
    if (session.remaining(friend.id)) return;
    const target = locate(all, friend);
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
    present(friend);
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
    if (!session.createRoom({ name, theme })) return refused(session, lock);
    sync();
    // They may have been changed or deleted while the question was up.
    const mover = session.friends.find(({ id }) => id === friend.id);
    if (mover && !session.replaceFriend({ ...mover, space: dest })) return refused(session, lock);
    if (mover) present({ ...mover, space: dest });
    else go(dest);
    play('save');
    say(mover ? words.builtPlace(mover.name, name) : `${name} is ready!`, 'cheer');
  }
  function replace(friend: Friend) {
    if (!session.replaceFriend(friend)) {
      refused(session, lock);
      return false;
    }
    update(session.friends);
    void redraw([friend.id]);
    return true;
  }
  function remove(ids: number[]) {
    if (!session.deleteResidents(ids)) return refused(session, lock, 'Not deleted');
    const kept = session.persistent ? all.filter((friend) => ids.includes(friend.id) && !friend.empty) : [];
    const next = session.friends;
    update(next);
    track(undefined);
    go(room, Math.min(page, pagesOf(members(next, room)).length - 1));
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
    if (!canAdd || !session.addEmptyResidents(room, Number(quantity))) return refused(session, lock);
    update(session.friends);
    go(room, locate(session.friends, session.friends.at(-1)!).page);
    play('arrive');
    say(Number(quantity) === 1 ? 'Someone new moved in!' : `${quantity} new characters moved in!`, 'hello');
  }
  function rename() {
    if (!session.renameRoom(room, roomName))
      return refused(session, lock, 'Try another name', 'You already have a place with that name.');
    change(session.rooms);
    close();
  }
  function deleteSpace() {
    if (room === 0) return;
    Alert.alert(`Delete ${space.name}?`,
      `Your logins and notes are safe. They move to ${rooms[0]!.name}. Free characters wave goodbye.`,
      [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete place', style: 'destructive', onPress: () => {
        if (!session.deleteRoom(room)) return refused(session, lock, 'Not deleted');
        sync();
        place({});
        zoom.current = 0.82;
        enter.current = undefined;
        go(0);
        say(`All tidied up! Your logins and notes are in ${rooms[0]!.name}.`);
      }}]);
  }
  function transfer(friend: Friend, dest: number, p?: Vector2) {
    if (session.remaining(friend.id)) return;
    const moved = { ...friend, space: dest };
    if (!replace(moved)) return;
    const next = all.map((item) => (item.id === friend.id ? moved : item));
    go(dest, locate(next, moved).page);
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
  function openBackup() {
    typed.current = false;
    openSettingsAt('safety');
    open('help');
  }
  // "Show me" in How do I…? leads to the real thing.
  function showMe(target: Show) {
    if (target === 'town') return close();
    if (target === 'search') return openLogins(true);
    if (target === 'import') return open(session.persistent ? 'bring' : 'add');
    if (target === 'fill' || target === 'safety' || target === 'look') {
      openSettingsAt(target);
      return open('help');
    }
    seek(false);
    assign(undefined);
    open(target);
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
          go: openBackup, last: false } : undefined;
  const parent = panel === 'howto' ? helpFrom : panel && backTo[panel];
  const previous = parent === 'detail' && f?.empty ? 'visitor' : parent;
  const goBack = previous && (() => {
    if (panel === 'bring' && typed.current) return leave();
    typed.current = false;
    open(previous);
  });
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
        <TopBar place={space.name} tint={theme.tint} shush={shush && quiet && !panel} settings={() => open('help')} places={() => open('spaces')} lock={lock} />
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
          <Pager page={page} pages={pages} go={(p) => go(room, p)} />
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
          <BottomBar find={() => openLogins(true)} town={() => refocus((n) => n + 1)} logins={() => openLogins()} add={() => openAdd()} />
        </View>
      </View>
      {panel && (
        <Sheet page={panel} title={panel === 'detail' ? f.name : titles[panel]} close={leave} back={goBack} help={helpOn[panel] && (() => {
          if (typed.current) return leave();
          ask(helpOn[panel]);
          helpedFrom(panel);
          open('howto');
        })}>
          {panel === 'howto' && <HowTo key={asked} start={asked} show={showMe} />}
          {panel === 'logins' && (
            <MyLogins all={all} rooms={rooms} blocked={blocked} session={session} focus={searching} choose={choose} copy={copy}
              add={() => openAdd()} select={() => open('exit')} bin={() => open('bin')}
              bring={() => open('bring')} checkup={() => open('checkup')} />
          )}
          {panel === 'bring' && (
            <BringIn session={session} rooms={rooms} lock={lock} touched={touched} backup={openBackup} close={close}
              moved={() => { sync(); place({}); void redraw(); }} />
          )}
          {panel === 'checkup' && <CheckUp session={session} choose={(friend) => { select(friend.id); choose(friend); }} />}
          {panel === 'bin' && (
            <RecentlyDeleted session={session} changed={() => session.active ? update(session.friends) : lock()} restored={(friend) => {
              present(friend);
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
          {isAddKind(panel) && (
            <AddTabs on={panel} go={(next) => { typed.current = false; open(next); }} only={!!visitor} />
          )}
          {panel === 'add' && !visitor && session.persistent && (
            <Wide icon="inside" label="Bring passwords in from another app" onPress={() => { typed.current = false; open('bring'); }} />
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
              <SpaceGrid list={rooms} people={all} selected={room} choose={(i) => go(i)} />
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
          {panel === 'move' && <SpaceGrid list={rooms} people={all} selected={f.space} choose={(i) => transfer(f, i)} />}
          {panel === 'create' && (
            <MakeSpace
              rooms={rooms}
              save={(r) => {
                if (!session.createRoom(r)) return refused(session, lock);
                sync();
                go(rooms.length);
              }}
            />
          )}
          {panel === 'help' && (
            <>
              <Settings start={settingsAt} calm={calm} setCalm={setCalm} badges={showBadges} toggleBadges={toggleBadges} close={close}
                credits={() => credit(true)} tour={tour} howto={() => { ask(undefined); helpedFrom('help'); open('howto'); }} safety={
                  <>
                    <Backup session={session} restored={() => {
                      sync();
                      place({});
                      visit(0);
                      flip(0);
                      void redraw();
                    }} />
                    {session.persistent && <AwayTime />}
                    <TakeOut session={session} />
                    {switchMethod && <LockChoice method={method} pick={switchMethod} />}
                  </>
                } />
            </>
          )}
        </Sheet>
      )}
      {exitRequest && <ExitWarning friends={list.filter((friend) => exitRequest.ids.includes(friend.id))} room={space.name}
        all={exitRequest.all} cancel={() => requestExit(undefined)} confirm={startExit} />}
      {departing && <DepartureLine friends={departing} finish={finishExit} cancel={() => depart(undefined)} />}
      {toast && <Toast key={toast.key} text={toast.text} act={toast.act} button={toast.button} />}
      <CreditsModal visible={credits} onClose={() => credit(false)} reduceMotion={still} />
    </View>
  );
}

// Which question the little "?" on a panel answers.
const helpOn: Partial<Record<Panel, QuestionId>> = {
  logins: 'find', detail: 'copy', move: 'move', rename: 'place-name', add: 'add', memory: 'note', populate: 'extra', create: 'build', spaces: 'visit', bin: 'restore', badge: 'icon', bring: 'import', checkup: 'checkup',
};

// Where the back arrow leads. Everything else simply closes.
const backTo: Partial<Record<Panel, Panel>> = {
  bin: 'logins', exit: 'logins', checkup: 'logins', bring: 'add', badge: 'detail', move: 'detail', rename: 'spaces', create: 'spaces',
};
