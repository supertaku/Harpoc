import { useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { words } from '../../copy';
import { TownIcon } from '../../ui/TownIcon';
import { maxNewResidents } from '../demo/session';
import { BringIn } from '../import/BringIn';
import { Backup } from '../pocket/Backup';
import { BadgePicker } from '../pocket/BadgePicker';
import { CheckUp } from '../pocket/CheckUp';
import { AddTabs, BottomBar, isAddKind, ManyAtOnce, TopBar } from '../pocket/HomeBars';
import { useTicks } from '../pocket/hooks';
import { Badge, Button, Field, Still, Wide, cream, honey, ink, mint, ui } from '../pocket/kit';
import { LockTown } from '../pocket/LockTown';
import { AddLogin, Details, WriteNote } from '../pocket/Login';
import { members, templates, wardrobe, type Friend } from '../pocket/model';
import { MyLogins, RecentlyDeleted } from '../pocket/MyLogins';
import { PipActor } from '../pocket/PipActor';
import { Bubble, PipSays, Typed } from '../pocket/PipSays';
import { MakeSpace, SpaceGrid } from '../pocket/Places';
import { GamePress } from '../pocket/Sakuga';
import { Scene } from '../pocket/Scene';
import { Switch } from '../pocket/Settings';
import { Reveal } from '../pocket/Sheet';
import { Speech } from '../pocket/Speech';
import { Sprite } from '../pocket/Sprite';
import { TakeOut } from '../pocket/TakeOut';
import { copiedNotice, Toast } from '../pocket/Toast';
import { CardOver, ChromeSettings, GoogleSteps, NewPhone, PhonePasswords, SignIn } from './examples';
import { Fold } from './Fold';
import { PretendSession } from './pretend';
import { fresh, type Place, type World } from './world';

export const stageWidth = 360, stageHeight = 580;
const flat = { top: 0, bottom: 0, left: 0, right: 0 };
const none = () => undefined;

export type Stagehand = {
  change: (next: Partial<World>) => void;
  /** Rolls the open panel by this much. */
  roll: (by: number, smooth: boolean) => void;
};
type Set = Stagehand['change'];

/** Harpoc in miniature: the real panels, wired to made-up logins. The real session never comes here. */
export function Stage({ start, hand }: { start?: Partial<World>; hand: Ref<Stagehand> }) {
  const still = useContext(Still);
  const waiting = useRef<() => void>(undefined);
  const [session] = useState(() => new PretendSession((card) => new Promise((done) => {
    waiting.current = done;
    set((old) => ({ ...old, card }));
  }), start?.twins));
  const [world, set] = useState<World>(() => ({ ...fresh, ...start }));
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const change = useCallback((next: Partial<World>) => {
    set((old) => ({ ...old, toast: undefined, ...next }));
    if ('card' in next && !next.card) {
      waiting.current?.();
      waiting.current = undefined;
    }
  }, []);
  useImperativeHandle(hand, () => ({
    change,
    roll: (by, smooth) => scroller.current?.scrollTo({ y: Math.max(0, offset.current + by), animated: smooth }),
  }), [change]);
  useEffect(() => () => session.clear(), [session]);
  const { at, hug } = world;
  const coming = world.coming === undefined ? undefined : session.person(world.coming);
  useEffect(() => {
    if (at !== 'town' || coming === undefined || hug || !session.friends.some(({ id, note, empty }) => id === coming && !note && !empty) || world.toast) return;
    const timer = setTimeout(() => change({ at: 'detail', who: coming, coming: undefined }), still ? 0 : 1700);
    return () => clearTimeout(timer);
  }, [at, coming, hug, still, change, session, world.toast]);
  const friend = session.friends.find(({ id }) => id === session.person(world.who)) ?? session.friends[0]!;
  const example = examples[at];
  return (
    <SafeAreaInsetsContext.Provider value={flat}>
      <View style={{ width: stageWidth, height: stageHeight, overflow: 'hidden', backgroundColor: '#A8ECDF' }}>
        {example ? example(world) : at === 'locked' ? <Locked world={world} /> : <Town world={world} session={session} set={change} busy={at !== 'town'} />}
        {!example && at !== 'town' && at !== 'locked' && (
          <Panel title={at === 'detail' ? friend.name : titles[at] ?? ''} close={() => change({ at: 'town' })}
            scroller={scroller} moved={(y) => { offset.current = y; }} page={at}>
            <Inside world={world} set={change} session={session} friend={friend} />
          </Panel>
        )}
        {world.card && <CardOver card={world.card} />}
        {!!world.toast && <Toast {...copiedNotice(world.toast)} />}
      </View>
    </SafeAreaInsetsContext.Provider>
  );
}

const examples: Partial<Record<Place, (world: World) => ReactNode>> = {
  app: (world) => <SignIn world={world} />,
  site: (world) => <SignIn world={world} site />,
  phone: (world) => <PhonePasswords world={world} />,
  chrome: (world) => <ChromeSettings world={world} />,
  google: () => <GoogleSteps />,
  newPhone: () => <NewPhone />,
};

const titles: Partial<Record<Place, string>> = {
  logins: 'My logins', add: 'New login', memory: 'New note', populate: 'More characters', create: 'New place', spaces: 'Places',
  rename: 'Rename this place', move: 'Move to…', icon: 'Pick an icon', clothes: 'Clothes', bin: 'Recently deleted', settings: 'Settings',
  fill: 'Filling in passwords', checkup: 'Password check-up', import: 'Bring passwords in',
};

function Panel({ title, close, scroller, moved, page, children }: {
  title: string; close: () => void; scroller: React.RefObject<React.ComponentRef<typeof ScrollView> | null>; moved: (y: number) => void; page: string; children: ReactNode;
}) {
  const reveal = useCallback((top?: 'top') => {
    if (top) scroller.current?.scrollTo({ y: 0, animated: false });
    else setTimeout(() => scroller.current?.scrollToEnd({ animated: false }), 90);
  }, [scroller]);
  useEffect(() => moved(0), [moved, page]);
  return (
    <View style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', backgroundColor: '#38273566', paddingTop: 30 }]}>
      <View style={[ui.panel, { maxHeight: '100%', borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0, paddingBottom: 8 }]}>
        <View style={ui.row}>
          <Text style={[ui.title, ui.fill]} numberOfLines={2}>{title}</Text>
          <Button icon="close" label="Close" onPress={close} />
        </View>
        <ScrollView ref={scroller} key={page} scrollEventThrottle={32} showsVerticalScrollIndicator={false} onScroll={(e) => moved(e.nativeEvent.contentOffset.y)}
          contentContainerStyle={{ gap: 12, paddingBottom: 10 }}>
          <Reveal.Provider value={reveal}>{children}</Reveal.Provider>
        </ScrollView>
      </View>
    </View>
  );
}

type Inner = { world: World; set: Set; session: PretendSession; friend: Friend };

// The same wiring as Home, for the panels a lesson can open.
function Inside({ world, set, session, friend }: Inner) {
  const { at, room } = world;
  const all = session.friends, rooms = session.rooms;
  const kind = isAddKind(at) && <AddTabs on={at} go={(next) => set({ at: next })} only={false} />;
  const arrived = (person: Friend) => set({ at: 'town', room: person.space, coming: person.id, toast: words.saved(person.name) });
  switch (at) {
    case 'logins':
      return (
        <MyLogins all={all} rooms={rooms} blocked={{}} session={session} focus={false} copy={none} add={() => set({ at: 'add' })} select={none}
          bring={() => set({ at: 'import' })} checkup={() => set({ at: 'checkup' })} bin={() => set({ at: 'bin' })} choose={(person) => set({ at: 'detail', who: person.id, coming: undefined })} />
      );
    case 'bin':
      return <RecentlyDeleted session={session} changed={none} opened={none}
        restored={(person) => set({ at: 'town', room: person.space, coming: person.id, toast: words.restored(person.name) })} />;
    case 'detail':
      return <Details key={friend.id} session={session} friend={friend} run={none} lock={none} touched={none} changed={(toast) => set({ toast })} copied={(toast) => set({ toast })}
        remove={() => set({ card: 'delete' })} move={() => set({ at: 'move' })} badge={() => set({ at: 'icon' })} style={() => set({ at: 'clothes' })} />;
    case 'add':
      return (
        <>
          {kind}
          <ManyAtOnce app={() => set({ at: 'import', pasting: false })} notes={() => set({ at: 'import', pasting: true })} />
          <AddLogin session={session} rooms={rooms} initial={room} all={all} id={session.nextResidentId} sprite={wardrobe + 5} touched={none} save={arrived} opened={none} />
        </>
      );
    case 'memory':
      return <>{kind}<WriteNote session={session} ordinal={1} id={session.nextResidentId} sprite={wardrobe + 11} room={room} touched={none} save={arrived} /></>;
    case 'populate':
      return <>{kind}<Populate {...{ world, set, session }} /></>;
    case 'create':
      return <>{kind}<MakeSpace rooms={rooms} save={(place) => { if (session.createRoom(place)) set({ at: 'town', room: rooms.length, toast: `${place.name} is ready!` }); }} /></>;
    case 'spaces':
      return (
        <>
          <SpaceGrid list={rooms} people={all} selected={room} choose={(i) => set({ at: 'town', room: i, coming: undefined })} />
          <Wide icon="add" label="Build a new place" tint={mint} onPress={() => set({ at: 'create' })} />
          <View style={[ui.row, { gap: 8 }]}>
            <View style={ui.fill}><Wide icon="edit" label="Rename" onPress={() => set({ at: 'rename' })} /></View>
            {room !== 0 && <View style={ui.fill}><Wide icon="bin" label="Delete" tint="#FFE3DD" onPress={none} /></View>}
          </View>
        </>
      );
    case 'rename':
      return <Rename {...{ world, set, session }} />;
    case 'move':
      return <SpaceGrid list={rooms} people={all} selected={friend.space} choose={(i) => {
        if (session.replaceFriend({ ...friend, space: i })) set({ at: 'town', room: i, coming: friend.id, toast: `${friend.name} moved to ${rooms[i]!.name}.` });
      }} />;
    case 'icon':
      return <Icon {...{ world, set, session, friend }} />;
    case 'clothes':
      return <Clothes {...{ world, set, session, friend }} />;
    case 'settings':
      return <Choices {...{ world, set, session }} />;
    case 'fill':
      return <FillSteps world={world} />;
    case 'checkup':
      return <CheckUp session={session} lock={none} joined={none} choose={(person) => set({ at: 'detail', who: person.id })} />;
    case 'import':
      return <BringIn session={session} rooms={rooms} lock={none} touched={none} moved={none} restored={none} notes={world.pasting} backup={() => set({ at: 'settings', group: 'safety' })}
        close={() => set({ at: 'town', parade: true })} />;
  }
}

function Populate({ world, set, session }: Omit<Inner, 'friend'>) {
  const [count, type] = useState('3');
  return (
    <>
      <PipSays text={`How many should move into ${session.rooms[world.room]!.name}? They’ll wait until you give them something to look after.`} />
      <Field placeholder={`1 to ${maxNewResidents}`} accessibilityLabel="How many characters" value={count} onChangeText={type} />
      <Wide label="Move them in" icon="done" tint={mint} onPress={() => {
        if (session.addEmptyResidents(world.room, Number(count))) set({ at: 'town', parade: true, toast: `${count} new characters moved in!` });
      }} />
    </>
  );
}

function Rename({ world, set, session }: Omit<Inner, 'friend'>) {
  const [name, type] = useState(session.rooms[world.room]!.name);
  return (
    <>
      <Field placeholder="Name of this place" value={name} onChangeText={type} />
      <Wide label="Save name" icon="done" tint={mint} onPress={() => { if (session.renameRoom(world.room, name)) set({ at: 'town' }); }} />
    </>
  );
}

function Icon({ world, set, session, friend }: Inner) {
  const [badge, choose] = useState(friend.badge);
  const [marker, stick] = useState(friend.marker);
  const mark = world.photo ? '🐶' : badge;
  return (
    <>
      <BadgePicker badge={mark} marker={marker} set={choose} choose={stick} setHead={none} />
      <Wide label="Use this icon" icon="done" tint={mint} onPress={() => {
        if (session.replaceFriend({ ...friend, badge: mark, marker })) set({ at: 'town', room: friend.space, coming: friend.id, photo: false, toast: words.updated });
      }} />
    </>
  );
}

function Clothes({ world, set, session, friend }: Inner) {
  const outfits = [friend.sprite, ...[3, 8, 12, 19, 25].map((n) => wardrobe + n)];
  const sprite = outfits[world.look % outfits.length]!;
  return (
    <>
      <View style={[ui.center, { backgroundColor: '#C6E9DF', borderRadius: 19, paddingVertical: 4 }]}><Sprite friend={{ sprite }} size={128} /></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'center' }}>
        {outfits.map((look, i) => (
          <GamePress key={look} accessibilityRole="button" accessibilityLabel={`Outfit ${i + 1}`} onPress={() => set({ look: i })}
            style={[ui.center, { width: 92, height: 74, borderRadius: 16, borderWidth: look === sprite ? 2.5 : 1, borderColor: look === sprite ? ink : '#DCC8A7', backgroundColor: look === sprite ? honey : '#FFFDF4' }]}>
            <Sprite friend={{ sprite: look }} size={64} />
          </GamePress>
        ))}
      </View>
      <Wide icon="shuffle" label="Surprise me" onPress={() => set({ look: world.look + 1 })} />
      <Wide icon="done" label="Looks good!" tint={mint} onPress={() => {
        if (session.replaceFriend({ ...friend, sprite })) set({ at: 'town', room: friend.space, coming: friend.id, toast: words.updated });
      }} />
    </>
  );
}

function Choices({ world, set, session }: Omit<Inner, 'friend'>) {
  const group = (name: World['group']) => ({ open: world.group === name, toggle: () => set({ group: world.group === name ? undefined : name }) });
  return (
    <>
      <Fold title="Filling in passwords" text="Ready to help" icon="wand" tint={mint} open={false} toggle={() => set({ at: 'fill' })}>{null}</Fold>
      <Fold {...group('safety')} title="Lock and backup" text="Keep your logins safe" icon="lock" tint="#CFE6FF">
        <Backup session={session} restored={none} />
        <Text style={ui.name}>Lock after leaving Harpoc</Text>
        <View style={[ui.row, { gap: 6 }]}>
          {['Right away', '1 minute', '5 minutes'].map((after) => (
            <GamePress key={after} accessibilityRole="radio" accessibilityLabel={`Lock after leaving: ${after}`} onPress={() => set({ after })}
              style={[ui.button, ui.fill, { backgroundColor: world.after === after ? honey : '#FFFDF4' }]}>
              <Text style={ui.sub}>{after}</Text>
            </GamePress>
          ))}
        </View>
        <TakeOut session={session} />
      </Fold>
      <Fold {...group('look')} title="Sound and look" text="Make it cosy" icon="music" tint="#E4D8FF">
        <Switch icon="music" label="Sounds" on={world.sounds} toggle={none} />
        <Switch icon="shuffle" label="Movement" text="Bouncing, walking and other animations" on={world.movement} toggle={() => set({ movement: !world.movement })} />
        <Switch icon="eyes" label="Icons in town" text="Show what each character looks after" on={world.icons} toggle={() => set({ icons: !world.icons })} />
        <Switch icon="list" label="Start with My logins" text="Open on the list instead of the town" on={!!world.list} toggle={() => set({ list: !world.list })} />
        <Switch icon="moon" label="Quiet Hours" text="No sounds or chatter. Slower walks." on={world.quiet} toggle={none} />
        <Text style={ui.name}>Sky</Text>
        <View style={[ui.row, { gap: 5 }]}>
          {[['Morning', '#FFEBB5'], ['Noon', '#AEE4F5'], ['Sunset', '#FFA97F'], ['Night', '#344373']].map(([name, tint]) => (
            <GamePress key={name} accessibilityRole="button" accessibilityLabel={name} onPress={() => set({ at: 'town', night: name === 'Night' })}
              style={[ui.button, ui.fill, { backgroundColor: tint }]}>
              <Text style={[ui.sub, { fontSize: 12, color: name === 'Night' ? cream : ink }]}>{name}</Text>
            </GamePress>
          ))}
        </View>
      </Fold>
    </>
  );
}

function FillSteps({ world }: { world: World }) {
  const steps = [
    ['Lock your phone', 'lock', true, ''],
    ['Choose Harpoc', 'phone', !!world.chosen, 'Pick Harpoc on the next screen, then come back.'],
  ] as const;
  return (
    <>
      <PipSays text={world.chosen ? 'Ready! Tap a sign-in box in any app and I’ll be there.' : 'I can type your logins for you. Just a few switches and we’re a team!'} />
      {steps.map(([title, icon, done, text]) => (
        <View key={title} style={{ borderWidth: 2, borderColor: done ? '#4FAE8B' : ink, borderRadius: 18, padding: 12, gap: 9, backgroundColor: done ? '#E6F8EE' : '#FFFDF4' }}>
          <View style={ui.row}>
            <TownIcon name={done ? 'done' : icon} size={22} color={ink} />
            <View style={ui.fill}><Text style={ui.name}>{title}</Text><Text style={ui.sub}>{done ? 'All set!' : text}</Text></View>
          </View>
          {!done && <Wide label={title} tint={honey} onPress={none} />}
        </View>
      ))}
    </>
  );
}

// Where the made-up people stand, clear of the bars above and below.
const standing = [[0.24, 0.36], [0.72, 0.42], [0.3, 0.58], [0.82, 0.6], [0.16, 0.48], [0.62, 0.3]] as const;
const person = 62;

function Actor({ friend, x, y, from = 0, delay = 0, icon, says, hug }: {
  friend: Friend; x: number; y: number; from?: number; delay?: number; icon: boolean; says?: string; hug?: boolean;
}) {
  const still = useContext(Still);
  const walks = !!from && !still;
  const [walking, walk] = useState(walks);
  const frame = useTicks(110, walking);
  const shift = useSharedValue(walks ? from : 0);
  useEffect(() => {
    if (!walks) return;
    shift.value = withDelay(delay, withTiming(0, { duration: 1150, easing: Easing.linear }));
    const timer = setTimeout(() => walk(false), delay + 1150);
    return () => clearTimeout(timer);
  }, [walks, delay, shift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x * stageWidth - person / 2, top: y * stageHeight - person }, style]}>
      {says && !walking && <View style={{ position: 'absolute', bottom: person - 2, left: person / 2 - 56 }}><Speech text={says} width={112} /></View>}
      <Sprite friend={friend} size={person} walking={walking} frame={frame} direction={walking ? from > 0 ? 'west' : 'east' : 'south'} />
      {hug && <Text style={{ position: 'absolute', left: person / 2 - 11, top: person * 0.62, fontSize: 17 }}>🔑</Text>}
      {icon && !friend.empty && !says && (
        <View style={{ position: 'absolute', left: person / 2 - 21, top: -20, transform: [{ scale: 0.68 }] }}><Badge mark={friend.badge} marker={friend.marker} /></View>
      )}
    </Animated.View>
  );
}

function Town({ world, session, set, busy }: { world: World; session: PretendSession; set: Set; busy: boolean }) {
  const { room, parade } = world;
  const rooms = session.rooms;
  const space = rooms[room] ?? rooms[0]!;
  const theme = templates[space.theme]!;
  const here = members(session.friends, room);
  const caller = world.coming !== undefined && here.find(({ id }) => id === session.person(world.coming!));
  const others = (parade ? here.slice(-standing.length) : here).filter((friend) => friend !== caller).slice(0, standing.length);
  const scene = useMemo(() => <Scene theme={space.theme} width={stageWidth * 1.5} height={stageHeight * 1.5} paused />, [space.theme]);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Still.Provider value={busy || !world.movement}>
        <View style={{ position: 'absolute', left: stageWidth * -0.25, top: stageHeight * -0.25, width: stageWidth * 1.5, height: stageHeight * 1.5 }}>{scene}</View>
        {world.night && <View style={[StyleSheet.absoluteFill, { backgroundColor: '#1D245C88' }]} />}
      </Still.Provider>
      {others.map((friend, i) => (
        <Actor key={friend.id + (parade ? 'p' : '')} friend={friend} x={standing[i]![0]} y={standing[i]![1]} icon={world.icons} from={parade ? -260 : 0} delay={i * 260} />
      ))}
      {caller && !busy && (
        <>
          <View style={{ position: 'absolute', left: stageWidth / 2 - 44, top: stageHeight * 0.52 - 19, width: 88, height: 32, borderRadius: 44, borderWidth: 4, borderColor: honey, backgroundColor: '#FFF3B088' }} />
          <Actor key={caller.id + 'c'} friend={caller} x={0.5} y={0.52} from={200} icon={world.icons} hug={world.hug} says={world.hug ? 'It’s safe!' : 'Here I am!'} />
        </>
      )}
      <TopBar place={space.name} tint={theme.tint} shush={world.quiet && !busy} settings={() => set({ at: 'settings' })} places={() => set({ at: 'spaces' })} lock={() => set({ at: 'locked' })} />
      <View style={{ position: 'absolute', bottom: 12, left: 8, right: 8 }}>
        <BottomBar find={() => set({ at: 'logins' })} town={none} logins={() => set({ at: 'logins' })} add={() => set({ at: 'add' })} />
      </View>
    </View>
  );
}

function Locked({ world }: { world: World }) {
  return (
    <View style={[ui.fill, { alignItems: 'center', justifyContent: 'flex-end', backgroundColor: '#AAE9FA', paddingBottom: 72 }]}>
      <LockTown width={stageWidth} height={stageHeight} />
      <Bubble tail="down" style={{ width: 270 }}><Typed center text={world.brandNew ? 'New phone? Tap I have a backup.' : world.chosen ? 'Your master password, please.' : 'Tap the fingerprint to come in.'} /></Bubble>
      <View style={[ui.row, { gap: 4 }]}>
        <PipActor act="guard" size={170} />
        <Button label={world.brandNew ? 'Set up Harpoc' : 'Open Harpoc'} icon={world.brandNew ? 'lock' : 'fingerprint'} big tint={honey} onPress={none} />
      </View>
      <View style={{ position: 'absolute', left: 12, bottom: 14 }}>
        <Button label={world.brandNew ? 'I have a backup' : 'Use master password'} onPress={none}>
          <Text style={[ui.sub, { paddingHorizontal: 12 }]}>{world.brandNew ? 'I have a backup' : 'Use master password'}</Text>
        </Button>
      </View>
    </View>
  );
}
