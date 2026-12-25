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
import { copiedNotice, Toast, type Notice } from './Toast';
import { AddTabs, BottomBar, isAddKind, ManyAtOnce, Pager, TopBar } from './HomeBars';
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
import { backupOverdue, isLate, oneNight } from './moments';
import { choose as remember, chosen, putOff, putOffFor } from './prefs';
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
  /** Pip's first words, when there is something to be glad about. */
  greeting?: string;
};
export function Home({ method, switchMethod, session, lock, hidden, calm, setCalm, tour, firstStep, greeting }: Props) {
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
  const [quantity, setQuantity] = useState('3');
  const [roomName, setRoomName] = useState('');
  const [exitRequest, requestExit] = useState<{ ids: number[]; all: boolean }>();
  const [departing, depart] = useState<Friend[]>();
  // The logins that were being looked at when someone chose Select several.
  const [listed, listThem] = useState<number[]>([]);
  const [pasting, pasteFirst] = useState(firstStep === 'paste');
  const [summon, beam] = useState<number>();
  const [follow, track] = useState<number>();
  const [positions, place] = useState<Record<string, Record<number, Vector2>>>({});
  const [panel, open] = useState<Panel | undefined>(() => firstStep === 'add' ? 'add' : (firstStep === 'import' || firstStep === 'paste') && session.persistent ? 'bring' :
    chosen('list-first') && session.friends.some((friend) => !friend.empty) ? 'logins' : undefined);
  const [selected, select] = useState(0);
  const [draft, dress] = useState<Appearance>();
  const [marker, setMarker] = useState<number>();
  const [badge, setBadge] = useState('');
  const [head, setHead] = useState<string>();
  const [credits, credit] = useState(false);
  const [toast, setToast] = useState<(Notice & { key: number }) | undefined>(() => greeting ? { text: greeting, act: 'cheer', key: 0 }
    : !firstStep && isLate(new Date()) && !putOffFor('late-hello', oneNight) ? { text: words.late, act: 'yawn', key: 0 } : undefined);
  const serial = useRef(0);
  const say = useCallback((text: string, act?: Act, button?: Notice['button']) =>
    setToast({ text, button, act, key: ++serial.current }), []);
  const juggling = useRef(false);
  const copied = useCallback((text: string) => {
    juggling.current = text === words.passwordCopied;
    setToast({ ...copiedNotice(text), key: ++serial.current });
  }, []);
  useEffect(() => {
    const listener = phoneTools()?.addListener?.('dropped', () => {
      if (!juggling.current) return;
      juggling.current = false;
      // Never over another message. That one may have an Undo.
      setToast((old) => old ?? { ...words.dropped, act: 'giggle', key: ++serial.current });
    });
    return () => listener?.remove();
  }, []);
  const [searching, seek] = useState(false);
  const [settingsAt, openSettingsAt] = useState<'fill' | 'safety' | 'look'>();
  const [asked, ask] = useState<QuestionId>();
  // How do I…? goes back to the panel it was opened from.
  const [helpFrom, helpedFrom] = useState<Panel>('help');
  // Later only puts off the tip it was said to.
  const [later, putAside] = useState<string[]>([]);
  const pressedBack = useRef(0);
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
    // Once a night is enough.
    if (toast.act === 'yawn') putOff('late-hello');
    const timer = setTimeout(() => setToast(undefined), toast.button ? 8000 : toast.act === 'yawn' ? 4600 : 3100);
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
    else if (departing) changedMind();
    else if (goBack) goBack();
    else if (panel) leave();
    else if (Date.now() - pressedBack.current < 3000) lock();
    else {
      pressedBack.current = Date.now();
      say(words.backAgain);
    }
  }, !hidden);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        requestExit(undefined);
        depart(undefined);
        // Whoever was walking to the door has left already.
        update(session.friends);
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
  function sync() {
    update(session.friends);
    change(session.rooms);
  }
  // Every way out of a page asks first when something would be lost.
  function careful(go: () => void) {
    if (!typed.current) return go();
    const file = typed.current === 'file';
    Alert.alert(file ? words.fileTitle : words.leaveTitle, file ? words.fileBody : words.leaveBody, [
      { text: file ? 'Go back' : 'Stay', style: 'cancel' },
      { text: file ? 'Leave it there' : 'Leave', style: 'destructive', onPress: () => { typed.current = false; go(); } },
    ]);
  }
  const leave = () => careful(close);
  function close() {
    typed.current = false;
    seek(false);
    openSettingsAt(undefined);
    pasteFirst(false);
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
  function choose(friend: Friend) {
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
    open('detail');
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
  // It was here already. Show that one, with what it just learned.
  function openTwin(id: number, learned: boolean) {
    const next = session.friends;
    const friend = next.find((item) => item.id === id);
    if (!friend) return refused(session, lock);
    present(friend);
    select(id);
    open('detail');
    play(learned ? 'save' : 'arrive');
    if (learned) say(words.updated, 'letter');
  }
  const waitingIn = (ids: number[]) => (session.persistent ? all.filter((friend) => ids.includes(friend.id) && !friend.empty) : []);
  function remove(ids: number[]) {
    if (!session.deleteResidents(ids)) return refused(session, lock, 'Not deleted');
    wave(ids, waitingIn(ids));
  }
  // They are deleted by now. This puts the town back together and offers a way back.
  function wave(ids: number[], kept: Friend[]) {
    const next = session.friends;
    update(next);
    track(undefined);
    go(room, Math.min(page, pagesOf(members(next, room)).length - 1));
    if (kept.length) say(words.deleted(kept.length), undefined, { label: 'Undo', go: () => bringBack(kept) });
    else say(words.left(ids.length));
    place((old) => Object.fromEntries(Object.entries(old).map(([where, spots]) =>
      [where, Object.fromEntries(Object.entries(spots).filter(([id]) => !ids.includes(Number(id))))])));
    block((old) => Object.fromEntries(Object.entries(old).filter(([id]) => !ids.includes(Number(id)))));
  }
  function bringBack(kept: Friend[]) {
    if (!session.restore(kept.map(({ id }) => id))) return refused(session, lock);
    // Someone on their own runs right back to the circle.
    if (kept.length === 1) present(kept[0]!);
    else update(session.friends);
    play('arrive');
    say(kept.length === 1 ? words.restored(kept[0]!.name) : 'Welcome back, everyone!', 'cheer');
  }
  function askExit(ids: number[], allInRoom = false) {
    if (!ids.length) return;
    requestExit({ ids, all: allInRoom });
  }
  function startExit() {
    if (!exitRequest || !session.active) return;
    const selected = all.filter((person) => exitRequest.ids.includes(person.id));
    const ids = selected.map((person) => person.id);
    if (!ids.length) return;
    requestExit(undefined);
    close();
    beam(undefined);
    if (still) return remove(ids);
    // Saved first. The walk to the door is only for show, and closing Harpoc during it changes nothing.
    // Characters without a login can't be brought back later, so they go only once the walk is over.
    const saved = waitingIn(ids).map(({ id }) => id);
    if (saved.length && !session.deleteResidents(saved)) return refused(session, lock, 'Not deleted');
    depart(selected);
  }
  function finishExit() {
    if (!departing) return;
    const ids = departing.map((person) => person.id);
    const kept = waitingIn(ids);
    const free = departing.filter(({ empty }) => empty).map(({ id }) => id);
    depart(undefined);
    if (kept.length && free.length && !session.deleteResidents(free)) return refused(session, lock, 'Not deleted');
    if (kept.length) wave(ids, kept);
    else remove(ids);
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
    if (ok) copied(words.passwordCopied);
    else say(words.copyFailed, 'oops');
  }
  function changedMind() {
    const kept = waitingIn((departing ?? []).map(({ id }) => id));
    depart(undefined);
    if (kept.length) bringBack(kept);
  }
  function openLogins(find = false) {
    seek(find);
    open('logins');
  }
  // Everyone from a backup is home. The town starts fresh in its first place.
  function cameBack() {
    sync();
    place({});
    visit(0);
    flip(0);
    void redraw();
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
    if (target === 'import' || target === 'paste') {
      pasteFirst(target === 'paste');
      return open(session.persistent ? 'bring' : 'add');
    }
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
  const step = !session.persistent || panel || summon !== undefined || quiet || toast?.act === 'yawn' ? undefined
    : !logins ? later.includes('add') ? undefined : { kind: 'add', text: 'Let’s move your first login in. It takes a minute!', action: 'Add a login', go: () => openAdd() }
      : !later.includes('fill') && !chosen('first-steps-done') && !readyToFill(readSetup()) ? { kind: 'fill', text: 'Want me to type your passwords for you in apps and websites?', action: 'Show me how',
        go: () => { openSettingsAt('fill'); open('help'); } }
        : !later.includes('backup') && !putOffFor('backup-later', 7 * 86_400_000) && needsBackup(session, logins) ? { kind: 'backup', ...(backupOverdue(session.backedUp) ? { text: words.packed, act: 'packed' as const } : { text: 'You’re collecting quite a crowd! Shall we make a backup?' }), action: 'Back up',
          go: openBackup } : undefined;
  const parent = panel === 'howto' ? helpFrom : panel && backTo[panel];
  const previous = parent === 'detail' && f?.empty ? 'visitor' : parent;
  const goBack = previous && (() => careful(() => open(previous)));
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
              <PipSays float size={66} text={step.text} act={'act' in step ? step.act : undefined}>
                <View style={[ui.row, { gap: 7 }]}>
                  <View style={ui.fill}><Wide label={step.action} tint={honey} onPress={step.go} /></View>
                  <Wide plain label="Later" onPress={() => {
                    if (step.kind === 'fill') remember('first-steps-done', true);
                    if (step.kind === 'backup') putOff('backup-later');
                    putAside([...later, step.kind]);
                  }} />
                </View>
              </PipSays>
            </View>
          )}
          <BottomBar find={() => openLogins(true)} town={() => refocus((n) => n + 1)} logins={() => openLogins()} add={() => openAdd()} />
        </View>
      </View>
      {panel && (
        <Sheet page={panel} title={panel === 'detail' ? f.name : panel === 'bring' && pasting ? 'Paste my notes' : titles[panel]} close={leave} back={goBack} help={helpOn[panel] && (() => careful(() => {
          ask(panel === 'bring' && pasting ? 'notes-in' : helpOn[panel]);
          helpedFrom(panel);
          open('howto');
        }))}>
          {panel === 'howto' && <HowTo key={asked} start={asked} show={showMe} />}
          {panel === 'logins' && (
            <MyLogins all={all} rooms={rooms} blocked={blocked} session={session} focus={searching} choose={choose} copy={copy}
              add={() => openAdd()} select={(ids) => { listThem(ids); open('exit'); }} bin={() => open('bin')}
              bring={() => { pasteFirst(false); open('bring'); }} checkup={() => open('checkup')} />
          )}
          {panel === 'bring' && (
            <BringIn session={session} rooms={rooms} lock={lock} touched={touched} backup={openBackup} close={close}
              key={pasting ? 'notes' : 'any'} notes={pasting} moved={() => { sync(); place({}); void redraw(); }}
              restored={() => { cameBack(); close(); say(words.welcomeHome, 'cheer'); }} />
          )}
          {panel === 'checkup' && <CheckUp session={session} lock={lock} choose={(friend) => { select(friend.id); choose(friend); }}
            joined={(friend) => { update(session.friends); say(words.joined(friend.name), 'cheer'); void redraw([friend.id]); }} />}
          {panel === 'bin' && (
            <RecentlyDeleted session={session} changed={() => session.active ? update(session.friends) : lock()} opened={(id) => openTwin(id, false)} restored={(friend) => {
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
              touched={touched}
              run={run}
              changed={(message) => { update(session.friends); play('save'); say(message); }}
              copied={copied}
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
            <AddTabs on={panel} go={(next) => careful(() => open(next))} only={!!visitor} />
          )}
          {panel === 'add' && !visitor && session.persistent && (
            <ManyAtOnce app={() => careful(() => { pasteFirst(false); open('bring'); })} notes={() => careful(() => { pasteFirst(true); open('bring'); })} />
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
              opened={openTwin}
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
          {panel === 'exit' && <ExitPicker friends={all.filter(({ id }) => listed.includes(id))} confirm={(ids) => askExit(ids, ids.length > 1 && ids.length === listed.length)} />}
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
                    <Backup session={session} restored={cameBack} />
                    {session.persistent && <AwayTime />}
                    <TakeOut session={session} />
                    {switchMethod && <LockChoice method={method} pick={switchMethod} />}
                  </>
                } />
            </>
          )}
        </Sheet>
      )}
      {exitRequest && <ExitWarning friends={all.filter((friend) => exitRequest.ids.includes(friend.id))}
        all={exitRequest.all} cancel={() => requestExit(undefined)} confirm={startExit} />}
      {departing && <DepartureLine friends={departing} finish={finishExit} cancel={changedMind} />}
      {toast && <Toast {...toast} key={toast.key} />}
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
