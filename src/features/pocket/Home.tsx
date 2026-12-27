import { useQuiet } from './QuietHours';
import { play } from './audio';
import { useCallback, useContext, useEffect, useMemo, useState, useRef } from 'react';
import { AppState, View, useWindowDimensions, StyleSheet } from 'react-native';
import { Alert } from './Ask';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { words } from '../../copy';
import type { CameraState } from '../../contracts/camera';
import { type Direction } from '../../contracts/world';
import { type Appearance } from '../../contracts/appearance';
import { AppearanceEditor } from '../customization/AppearanceEditor';
import type { LockSetting } from '../demo/symbolLock';
import { phoneTools } from '../demo/autofill';
import type { DemoSession } from '../demo/session';
import { CreditsModal } from '../credits/CreditsModal';
import { PipSays } from './PipSays';
import type { Act } from './PipActor';
import { copiedNotice, Toast, type Notice } from './Toast';
import { AddTabs, isAddKind, Pager, TopBar, type AddKind } from './HomeBars';
import { LockChoice } from './LockChoice';
import { PocketWorld } from './PocketWorld';
import { LabWorld } from './LabWorld';
import { freeText, labDoors } from './labDoors';
import { keepPlan, planLab, type LabPlan } from './labPlan';
import { BadgePicker } from './BadgePicker';
import { MakeSpace, SpaceGrid } from './Places';
import { AddLogin, Details, WriteNote } from './Login';
import { hub } from './fan';
import { Menu } from './Menu';
import { HarpocId } from './HarpocId';
import { YourName } from './YourName';
import { MyLogins, RecentlyDeleted } from './MyLogins';
import { Backup, needsBackup } from './Backup';
import { Settings } from './Settings';
import { readSetup, readyToFill } from './FillSetup';
import { Footer, Sheet } from './Sheet';
import { residentPortrait } from './Sprite';
import { appearance, pack } from './wardrobe';
import { Still, Field, Labelled, Pair, Tile, Wide, ui } from './kit';
import { guessBadge, newLogo, placeToBuild, plainKey } from './guess';
import { type Friend, type Space, isArrivals, labTheme, lookOf, members, mostPlaces, neighbor, roomToBuild, templates, wardrobe } from './model';
import { freeIn, locate, openSpots, pagesOf, spotsPerPage } from './seating';
import { clearRemovedImages } from './badgeLibrary';
import { ExitPicker, ExitWarning } from './Exits';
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
  id: 'Harpoc ID',
  me: 'Your name',
  howto: 'How do I…?',
  bring: 'Many at once',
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
  // Whoever is walking to the exit door. They are deleted already.
  const [departing, depart] = useState<Friend[]>();
  const walking = useRef<Set<number>>(new Set());
  // The logins that were being looked at when someone chose Select several.
  const [listed, listThem] = useState<number[]>([]);
  const [pasting, pasteFirst] = useState(false);
  const [summon, beam] = useState<number>();
  // Somebody is in the air, so the menu makes room for where they can go.
  const [carrying, carry] = useState(false);
  const [panel, open] = useState<Panel | undefined>(() => firstStep === 'add' ? 'add' : firstStep === 'import' && session.persistent ? 'bring' :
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
  const [settingsAt, openSettingsAt] = useState<'fill' | 'safety'>();
  const [asked, ask] = useState<QuestionId>();
  // How do I…? goes back to the panel it was opened from.
  const [helpFrom, helpedFrom] = useState<Panel>('help');
  const [moving, buildFor] = useState(false);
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
  const zoom = useRef(1);
  const enter = useRef<Direction | undefined>(undefined);
  const [focus, refocus] = useState(0);
  const space = rooms[room]!, inLab = space.theme === labTheme;
  const list = useMemo(() => members(all, room), [all, room]);
  // In the lab everybody waits next to the others from the same app, and nobody is free.
  const kept = useRef<LabPlan>(undefined);
  const labCamera = useRef<CameraState>(undefined);
  const plan = useMemo(() => (inLab ? (kept.current = keepPlan(list.filter(({ empty }) => !empty), kept.current)) : planLab([])), [inLab, list]);
  const labDoorways = useMemo(() => labDoors(rooms, all), [rooms, all]);
  const [guided, showGuide] = useState(() => !chosen('met-lab'));
  const shown = pagesOf(list);
  const pages = inLab ? Math.max(1, ...[...plan.values()].map((stand) => stand.page + 1)) : shown.length;
  const visible = shown[page] ?? [];
  const f = all.find((item) => item.id === selected)!;
  const theme = lookOf(space.theme);
  const canBuild = roomToBuild(rooms);
  const free = openSpots(list);
  // How many could still move into each place, and where a new login goes: here, or to the first place with somebody free.
  const vacant = useMemo(() => rooms.map((_, i) => freeIn(all, i).length), [rooms, all]);
  const roomy = rooms.findIndex(({ theme }, i) => theme !== labTheme && vacant[i]! > 0);
  const homeFor = visitor || (!inLab && (vacant[room] || roomy < 0)) ? room : roomy < 0 ? rooms.findIndex(({ theme }) => theme !== labTheme) : roomy;
  const canAdd = /^\d+$/.test(quantity) && Number(quantity) >= 1 && Number(quantity) <= free;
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
    // Once, for everyone who moved in before their app had a logo here.
    const logos = chosen('real-logos') ? [] : session.friends.filter((friend) => !friend.empty && !friend.note && !plain.includes(friend) && newLogo(friend));
    remember('real-logos', true);
    for (const friend of logos) session.replaceFriend({ ...friend, badge: newLogo(friend)! });
    if (logos.length) update(session.friends);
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
    const release = setTimeout(() => beam(undefined), 3200);
    return () => clearTimeout(release);
  }, [summon, panel, hidden]);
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
    if (departing) settleExit();
    if (index !== room) play('travel');
    visit(index);
    flip(p);
    beam(undefined);
    refocus((n) => n + 1);
  }
  // Show someone who was just added, changed or brought back, waving from their spot.
  function present({ id }: Pick<Friend, 'id'>) {
    const next = session.friends;
    update(next);
    const friend = next.find((item) => item.id === id);
    if (!friend) return;
    go(friend.space, pageFor(friend));
    beam(id);
  }
  // In the lab people are sorted by app, so their page is not the one of their number.
  function pageFor(friend: Friend) {
    if (session.rooms[friend.space]?.theme !== labTheme) return locate(friend).page;
    kept.current = keepPlan(members(session.friends, friend.space).filter(({ empty }) => !empty), kept.current);
    return kept.current.get(friend.id)?.page ?? 0;
  }
  function choose(friend: Friend) {
    if (session.remaining(friend.id)) return;
    go(friend.space, pageFor(friend));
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
    // Not when they picked another place by hand.
    const theme = friend.note || !canBuild || friend.space !== homeFor ? undefined : placeToBuild(friend.name, rooms);
    if (theme !== undefined)
      say(words.offerPlace(friend.name, templates[theme]!.name), 'letter', { label: 'Yes, build it!', go: () => build(friend, { name: templates[theme]!.name, theme }) });
    else say(words.saved(friend.name), 'letter');
    void redraw([friend.id]);
  }
  // A new place for someone who moves in straight away.
  function build(friend: Friend, place: Space) {
    const { name } = place;
    const dest = session.rooms.length, stays = inLab && isArrivals(session.rooms[friend.space]?.name ?? '');
    if (!roomToBuild(session.rooms)) return townFull();
    if (!session.createRoom(place)) return refused(session, lock);
    sync();
    // They may have been changed or deleted while the question was up.
    const mover = session.friends.find(({ id }) => id === friend.id);
    if (mover && !Array.isArray(session.send(mover.id, dest))) return refused(session, lock);
    sync();
    // From the lab there is usually somebody else to carry next.
    if (stays) close();
    else if (mover) present(mover);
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
  const townFull = () => { play('oops'); say(words.townFull(mostPlaces), 'think'); };
  function newPlace(friend?: Friend) {
    if (!canBuild) return townFull();
    if (friend) select(friend.id);
    buildFor(!!friend);
    open('create');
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
    close();
    if (!inLab) flip(Math.min(page, pagesOf(members(next, room)).length - 1));
    beam(undefined);
    if (kept.length) say(words.deleted(kept.length), undefined, { label: 'Undo', go: () => bringBack(kept) });
    else say(words.left(ids.length));
    block((old) => Object.fromEntries(Object.entries(old).filter(([id]) => !ids.includes(Number(id)))));
  }
  function bringBack(kept: Friend[]) {
    if (!session.restore(kept.map(({ id }) => id))) return refused(session, lock);
    // Someone on their own waves from their old spot.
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
    // Only whoever is on screen walks out.
    const here = new Set((inLab ? list.filter(({ id }) => plan.get(id)?.page === page) : visible).map(({ id }) => id));
    if (still || !ids.some((id) => here.has(id))) return remove(ids);
    // Saved first. The walk to the door is only for show, and closing Harpoc during it changes nothing.
    // Characters without a login can't be brought back later, so they go only once the walk is over.
    const saved = waitingIn(ids).map(({ id }) => id);
    if (saved.length && !session.deleteResidents(saved)) return refused(session, lock, 'Not deleted');
    walking.current = new Set(ids.filter((id) => here.has(id)));
    depart(selected);
    if (saved.length) say(words.deleted(saved.length), undefined, { label: 'Undo', go: () => { depart(undefined); bringBack(selected.filter(({ id }) => saved.includes(id))); } });
  }
  function walkedOut(id: number) {
    walking.current.delete(id);
    if (!walking.current.size) settleExit();
  }
  // The town shows what was saved before they set off, and whoever is free takes over their spots.
  function settleExit() {
    if (!departing) return;
    const free = departing.filter(({ empty }) => empty).map(({ id }) => id);
    depart(undefined);
    if (free.length && !session.deleteResidents(free)) return refused(session, lock, 'Not deleted');
    const next = session.friends;
    update(next);
    if (!inLab) flip((old) => Math.min(old, pagesOf(members(next, room)).length - 1));
    if (free.length === departing.length) say(words.left(free.length));
    const gone = departing.map(({ id }) => id);
    block((old) => Object.fromEntries(Object.entries(old).filter(([id]) => !gone.includes(Number(id)))));
  }
  function populate() {
    if (!canAdd || !session.addEmptyResidents(room, Number(quantity))) return refused(session, lock);
    update(session.friends);
    go(room, locate(session.friends.at(-1)!).page);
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
        zoom.current = 1;
        enter.current = undefined;
        go(0);
        say(`All tidied up! Your logins and notes are in ${rooms[0]!.name}.`);
      }}]);
  }
  // They take over from a free character there, with everything that one was doing. True once they moved.
  function transfer(friend: Friend, dest: number) {
    if (session.remaining(friend.id) || dest === friend.space) return false;
    const { name } = rooms[dest]!, moved = session.send(friend.id, dest);
    if (moved === 'full') {
      play('oops');
      say(words.placeFull(name), 'think');
      return false;
    }
    if (!moved) {
      refused(session, lock);
      return false;
    }
    // In the lab the next one is waiting already.
    if (inLab) {
      close();
      beam(undefined);
      update(session.friends);
    } else present(friend);
    play('arrive');
    say(words.movedTo(friend.name, name), undefined, { label: 'Undo', go: () => {
      if (!session.unsend(moved)) return refused(session, lock);
      if (inLab) update(session.friends);
      else present(friend);
      play('back');
      setToast(undefined);
    } });
    return true;
  }
  // Dropped on another spot of the same page. Whoever is there takes theirs.
  function sit(friend: Friend, spot: number) {
    play('drop');
    if (summon === friend.id) beam(undefined);
    if (!session.moveTo(friend.id, page * spotsPerPage + spot)) return refused(session, lock);
    update(session.friends);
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
  function openLogins(find = false) {
    seek(find);
    open('logins');
  }
  // Pip says hello once, on the first visit to town.
  function met() {
    remember('met-pip', true);
    putAside([...later, 'hello']);
  }
  // Asked once, whatever they answer. It can always be changed in Settings.
  function askedName() {
    remember('asked-name', true);
    putAside([...later, 'name']);
  }
  // Everyone from a backup is home. The town starts fresh in its first place.
  function cameBack() {
    sync();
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
    if (target === 'search') return openLogins(true);
    if (target === 'import' || target === 'paste') {
      pasteFirst(target === 'paste');
      return open(session.persistent ? 'bring' : 'add');
    }
    if (target === 'fill' || target === 'safety') {
      openSettingsAt(target);
      return open('help');
    }
    if (target === 'lab') {
      const at = rooms.findIndex(({ theme }) => theme === labTheme);
      // Nobody waits there yet, so first they need to come in.
      if (at < 0) {
        open(session.persistent ? 'bring' : 'add');
        return say(words.labEmpty);
      }
      labCamera.current = undefined;
      go(at);
      return showGuide(true);
    }
    seek(false);
    assign(undefined);
    open(target);
  }
  function openAdd(friend?: Friend) {
    assign(friend);
    open('add');
  }
  // Left and right lead through the pages of a place first, and then on to the next one.
  const turnTo = (d: Direction) => (d === 'east' && page < pages - 1 ? page + 1 : d === 'west' && page > 0 ? page - 1 : undefined);
  const opens = (d: Direction) => turnTo(d) === undefined && neighbor(room, d, rooms.length) !== room;
  const doors = Object.fromEntries((['north', 'south', 'west', 'east'] as const).flatMap((d) => {
    const turn = turnTo(d), dest = rooms[neighbor(room, d, rooms.length)]!;
    return turn !== undefined ? [[d, { name: `Page ${turn + 1}`, mark: '📄' }]] : dest === space ? [] : [[d, { name: dest.name, mark: lookOf(dest.theme).mark }]];
  }));
  const logins = all.filter((friend) => !friend.empty).length;
  // One gentle next step at a time, never a wall of setup.
  const step = !session.persistent || inLab || panel || summon !== undefined || quiet || toast?.act === 'yawn' ? undefined
    : !later.includes('hello') && !chosen('met-pip') ? toast ? undefined : { kind: 'hello', act: 'hello' as const, text: words.hello, action: 'Show me', later: 'Got it',
      go: () => { met(); ask(undefined); helpedFrom('help'); open('howto'); } }
    : !logins ? later.includes('add') ? undefined : { kind: 'add', text: 'Let’s move your first login in. It takes a minute!', action: 'Add a login', go: () => openAdd() }
      : !later.includes('fill') && !chosen('first-steps-done') && !readyToFill(readSetup()) ? { kind: 'fill', text: 'Want me to type your passwords for you in apps and websites?', action: 'Show me how',
        go: () => { openSettingsAt('fill'); open('help'); } }
        : !later.includes('backup') && !putOffFor('backup-later', 7 * 86_400_000) && needsBackup(session, logins) ? { kind: 'backup', ...(backupOverdue(session.backedUp) ? { text: words.packed, act: 'packed' as const } : { text: 'You’re collecting quite a crowd! Shall we make a backup?' }), action: 'Back up',
          go: openBackup }
          // Last, because everything before it keeps logins safe.
          : !later.includes('name') && !session.owner?.name && !chosen('asked-name') ? { kind: 'name', text: words.askName, action: 'Tell Pip', later: 'Not now',
            go: () => { askedName(); open('me'); } } : undefined;
  const homes = rooms.flatMap(({ theme }, i) => (theme === labTheme ? [] : [i]));
  const parent = panel === 'howto' ? helpFrom : panel === 'create' && moving ? 'move' : panel && backTo[panel];
  const previous = parent === 'detail' && f?.empty ? 'visitor' : parent;
  const addTabs = (on: AddKind) => <AddTabs on={on} only={!!visitor || !session.persistent} go={(next) => careful(() => { pasteFirst(false); open(next); })} />;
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
          if (!replace({ ...f, look: draft })) return;
          close();
          if (inLab) say(words.dressed(f.name), 'cheer');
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
        accessibilityElementsHidden={!!panel || !!exitRequest}
        importantForAccessibility={panel || exitRequest ? 'no-hide-descendants' : 'auto'}
      >
        {inLab ? (
          <LabWorld key={'lab' + page} friends={list} plan={plan} page={page} doors={labDoorways} camera={labCamera} showBadges={showBadges} blocked={blocked}
            paused={!!panel || hidden || !!exitRequest} focus={focus} summon={summon} picked={selected}
            guide={guided && !panel} endGuide={() => { remember('met-lab', true); showGuide(false); }}
            leaving={departing ?? nobody} asking={!!exitRequest} left={walkedOut} onTap={choose} onSend={transfer} onBuild={newPlace} onVisit={(to) => go(to)}
            onExit={(friend) => askExit([friend.id])} onExitTap={() => say(words.exitDoor)} onCarrying={carry} width={width} height={height}
            bars={{ top: safe.top + 64, bottom: safe.bottom + 15 + hub }} />
        ) : <PocketWorld
          zoom={zoom}
          showBadges={showBadges}
          enter={enter}
          key={room + '-' + page}
          focus={focus}
          theme={space.theme}
          friends={visible}
          width={width}
          height={height}
          onMove={(friend, d) => { play('drop'); transfer(friend, neighbor(room, d, rooms.length)); }}
          onSeat={sit}
          onTap={choose}
          onExit={(friend) => askExit([friend.id])}
          blocked={blocked}
          paused={!!panel || hidden || !!exitRequest}
          leaving={departing ?? nobody}
          asking={!!exitRequest}
          left={walkedOut}
          onExitTap={() => say(words.exitDoor)}
          summon={summon}
          onCarrying={carry}
          onGo={(d) => {
            const turn = turnTo(d), dest = neighbor(room, d, rooms.length);
            if (turn !== undefined) go(room, turn);
            else if (dest !== room) go(dest);
          }}
          doors={doors}
          open={(d) => opens(d) && rooms[neighbor(room, d, rooms.length)]!.theme !== labTheme}
          bars={{ top: safe.top + 64, bottom: safe.bottom + 15 + hub }}
        />}
        <TopBar place={space.name} tint={theme.tint} shush={shush && quiet && !panel} settings={() => open('help')} places={() => open('spaces')} lock={lock} />
        <View
          pointerEvents={carrying ? 'none' : 'box-none'}
          style={{
            position: 'absolute',
            alignItems: 'center',
            bottom: safe.bottom + 15,
            left: 8,
            right: 8,
            gap: 10,
            opacity: carrying ? 0 : 1,
          }}
        >
          {step && (
            <View style={{ width: '100%', maxWidth: 430 }}>
              <PipSays float size={66} text={step.text} act={'act' in step ? step.act : undefined}>
                <View style={[ui.row, { gap: 7 }]}>
                  <View style={ui.fill}><Wide label={step.action} look="main" onPress={step.go} /></View>
                  <Wide look="quiet" label={('later' in step && step.later) || 'Later'} onPress={() => {
                    if (step.kind === 'hello') return met();
                    if (step.kind === 'name') return askedName();
                    if (step.kind === 'fill') remember('first-steps-done', true);
                    if (step.kind === 'backup') putOff('backup-later');
                    putAside([...later, step.kind]);
                  }} />
                </View>
              </PipSays>
            </View>
          )}
          {/* Beside the menu button in the corner. */}
          <View pointerEvents="box-none" style={[ui.center, { alignSelf: 'stretch', height: hub, marginRight: hub + 14 }]}>
            <Pager page={page} pages={pages} go={(p) => go(room, p)} />
          </View>
        </View>
      </View>
      {/* Before the pages, so whatever opens covers it. */}
      <Menu asking={!!step} away={!!panel || carrying || !!exitRequest || (inLab && guided)} go={(to) => {
        if (to === 'add') openAdd();
        else if (to === 'logins') openLogins();
        // The menu is only there on the map, so Town leads on to every other place.
        else open('spaces');
      }} />
      {panel === 'id' && session.owner && (
        <HarpocId close={close} paused={hidden} facts={{ ...session.owner, places: rooms.length, logins: all.filter(({ empty, note }) => !empty && !note).length,
          notes: all.filter(({ note }) => note).length }} />
      )}
      {panel && panel !== 'id' && (
        <Sheet page={panel} title={panel === 'detail' ? f.name : panel === 'bring' && pasting ? 'My notes' : titles[panel]} close={leave} back={goBack} help={helpOn[panel] && (() => careful(() => {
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
              tabs={addTabs('bring')} key={pasting ? 'notes' : 'any'} notes={pasting} moved={(to) => {
                sync();
                // The town behind this page goes to them already, so they are there however it is closed.
                if (to !== undefined) {
                  visit(to);
                  flip(0);
                  beam(undefined);
                }
                void redraw();
              }}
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
              <Footer><Wide label="Use this icon" icon="done" look="main" disabled={!badge.trim()} onPress={() => {
                if (replace({ ...f, badge, marker, head })) { play('save'); close(); }
              }} /></Footer>
            </>
          )}
          {isAddKind(panel) && addTabs(panel)}
          {panel === 'memory' && (
            <WriteNote
              touched={touched}
              ordinal={all.filter((person) => person.note).length + 1}
              session={session}
              id={visitor?.id ?? session.nextResidentId}
              sprite={visitor?.sprite ?? wardrobe + 1200 + session.nextResidentId}
              initialFriend={visitor}
              room={homeFor}
              save={saveResident}
            />
          )}
          {panel === 'visitor' && (
            <>
              <PipSays text="This one’s free! What should they look after for you?" />
              <Wide label="A login" icon="lock" look="main" onPress={() => open('add')} />
              <Wide label="A private note" icon="edit" onPress={() => open('memory')} />
              <View style={[ui.row, { gap: 8 }]}>
                <Tile icon="outfit" label="Clothes" onPress={() => {
                  if (pack) { dress(f.look ?? appearance(f.sprite)); open('outfit'); }
                }} />
                <Tile icon="map" label="Move" onPress={() => open('move')} />
                <Tile icon="bin" label="Delete" danger onPress={() => askExit([f.id])} />
              </View>
            </>
          )}
          {panel === 'add' && (
            <AddLogin
              session={session}
              rooms={rooms}
              initial={homeFor}
              free={vacant}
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
              {canBuild ? <Wide icon="map" label="Build a new place" look="main" onPress={() => newPlace()} /> : <PipSays text={words.townFull(mostPlaces)} />}
              {!inLab && <Wide icon="skin" label="More characters" onPress={() => open('populate')} />}
              {(!inLab || !plan.size) && (
                <Pair>
                  {!inLab && <Wide icon="edit" label="Rename" onPress={() => { setRoomName(space.name); open('rename'); }} />}
                  {room !== 0 && <Wide icon="bin" label="Delete" look="danger" onPress={deleteSpace} />}
                </Pair>
              )}
            </>
          )}
          {panel === 'rename' && (
            <>
              <Labelled label="Name"><Field accessibilityLabel="Name of this place" maxLength={24} value={roomName} onChangeText={setRoomName} /></Labelled>
              <Wide label="Save name" icon="done" look="main" disabled={!roomName.trim()} onPress={rename} />
            </>
          )}
          {panel === 'populate' && (
            <>
              <PipSays text={free ? `How many should move into ${space.name}? They’ll wait until you give them something to look after.` : `Every spot in ${space.name} is taken. Give someone who’s free a login, or build a new place!`} />
              {free > 0 && (
                <>
                  <Field placeholder={String(Math.min(3, free))} accessibilityLabel="How many characters" keyboardType="number-pad" maxLength={3} value={quantity} onChangeText={setQuantity} />
                  <Wide label="Move them in" icon="done" look="main" disabled={!canAdd} onPress={populate} />
                </>
              )}
            </>
          )}
          {panel === 'exit' && <ExitPicker friends={all.filter(({ id }) => listed.includes(id))} confirm={(ids) => askExit(ids, ids.length > 1 && ids.length === listed.length)} />}
          {panel === 'move' && (
            <>
              <PipSays text={f.empty ? 'Where shall they go?' : `Where shall ${f.name} live? They take over from someone free there.`} />
              {/* Nobody can be sent back to the lab. */}
              <SpaceGrid list={homes.map((i) => rooms[i]!)} people={all.map((one) => ({ ...one, space: homes.indexOf(one.space) }))} selected={homes.indexOf(f.space)}
                notes={homes.map((i) => (i === f.space ? 'Lives here' : freeText(f.empty ? openSpots(members(all, i)) : freeIn(all, i).length)))}
                choose={(i) => transfer(f, homes[i]!)} />
              {canBuild && <Wide icon="map" label="Build a new place" onPress={() => newPlace(f)} />}
            </>
          )}
          {panel === 'create' && (
            <MakeSpace
              rooms={rooms}
              save={(r) => {
                if (moving && f) return build(f, r);
                if (!roomToBuild(session.rooms)) return townFull();
                if (!session.createRoom(r)) return refused(session, lock);
                sync();
                // The new door is there at once. Whoever was looking at the lab stays.
                if (inLab) close();
                else go(rooms.length);
              }}
            />
          )}
          {/* The card drops in with the new name on it. */}
          {panel === 'me' && <YourName session={session} lock={lock} touched={touched} done={() => open('id')} />}
          {panel === 'help' && (
            <>
              <Settings start={settingsAt} calm={calm} setCalm={setCalm} badges={showBadges} toggleBadges={toggleBadges} close={close}
                card={() => open('id')} rename={() => open('me')} named={!!session.owner?.name}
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
      {toast && <Toast {...toast} key={toast.key} />}
      <CreditsModal visible={credits} onClose={() => credit(false)} reduceMotion={still} />
    </View>
  );
}

const nobody: Friend[] = [];

// Which question the little "?" on a panel answers.
const helpOn: Partial<Record<Panel, QuestionId>> = {
  logins: 'find', add: 'add', bring: 'import',
};

// Where the back arrow leads. Everything else simply closes.
const backTo: Partial<Record<Panel, Panel>> = {
  id: 'help', me: 'help', bin: 'logins', exit: 'logins', checkup: 'logins', bring: 'add', badge: 'detail', move: 'detail', rename: 'spaces', create: 'spaces', populate: 'spaces',
};
