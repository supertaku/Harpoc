import { useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { words } from '../../copy';
import { TownIcon } from '../../ui/TownIcon';
import { BringIn } from '../import/BringIn';
import { Backup } from '../pocket/Backup';
import { AddTabs, TopBar } from '../pocket/HomeBars';
import { acting } from '../pocket/Figure';
import { useTicks } from '../pocket/hooks';
import { Badge, Button, Choice, Still, Wide, honey, ink, mint, ui, NamePlate, hasLogo } from '../pocket/kit';
import { LockTown } from '../pocket/LockTown';
import { AddLogin, Details } from '../pocket/Login';
import { placeOf } from '../pocket/maps';
import { board, type Seat } from '../pocket/maps/board';
import { labTheme, lookOf, members, wardrobe, type Friend } from '../pocket/model';
import { Menu } from '../pocket/Menu';
import { MyLogins } from '../pocket/MyLogins';
import { spotOf } from '../pocket/neighbours';
import { PipActor } from '../pocket/PipActor';
import { Bubble, PipSays, Typed } from '../pocket/PipSays';
import { Scene } from '../pocket/Scene';
import { pagesOf } from '../pocket/seating';
import { Foot, Reveal, type Part } from '../pocket/Sheet';
import { Speech } from '../pocket/Speech';
import { Sprite } from '../pocket/Sprite';
import { TakeOut } from '../pocket/TakeOut';
import { copiedNotice, Toast } from '../pocket/Toast';
import { CardOver, ChromeSettings, GoogleSteps, NewPhone, PhonePasswords, SignIn } from './examples';
import { Fold } from './Fold';
import { LabStage } from './LabStage';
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
  const [session] = useState(() => {
    const made = new PretendSession((card) => new Promise((done) => {
      waiting.current = done;
      set((old) => ({ ...old, card }));
    }));
    if (start?.at === 'lab') made.arrive();
    return made;
  });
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
        {example ? example(world) : at === 'locked' ? <Locked world={world} /> : at === 'lab' || start?.at === 'lab'
          ? <LabStage world={world} session={session} set={change} width={stageWidth} height={stageHeight} busy={at !== 'lab'} />
          : <Town world={world} session={session} set={change} busy={at !== 'town'} />}
        {!example && at !== 'town' && at !== 'lab' && at !== 'locked' && (
          <Panel title={at === 'detail' ? friend.name : titles[at] ?? ''} close={() => change({ at: start?.at === 'lab' ? 'lab' : 'town' })}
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
  phone: (world) => <PhonePasswords world={world} />,
  chrome: (world) => <ChromeSettings world={world} />,
  google: () => <GoogleSteps />,
  newPhone: () => <NewPhone />,
};

const titles: Partial<Record<Place, string>> = {
  logins: 'My logins', add: 'New login', settings: 'Settings', fill: 'Filling in passwords', import: 'Many at once',
};

function Panel({ title, close, scroller, moved, page, children }: {
  title: string; close: () => void; scroller: React.RefObject<React.ComponentRef<typeof ScrollView> | null>; moved: (y: number) => void; page: string; children: ReactNode;
}) {
  const reveal = useCallback((to?: 'top' | Part) => {
    // Lessons have no keyboard, and their finger already rolls to what it presses.
    if (typeof to === 'object') return;
    if (to) scroller.current?.scrollTo({ y: 0, animated: false });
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
          <Foot.Provider value={undefined}><Reveal.Provider value={reveal}>{children}</Reveal.Provider></Foot.Provider>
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
  const arrived = (person: Friend) => set({ at: 'town', room: person.space, coming: person.id, toast: words.saved(person.name) });
  switch (at) {
    case 'logins':
      return (
        <MyLogins all={all} rooms={rooms} blocked={{}} session={session} focus={false} copy={none} add={() => set({ at: 'add' })} select={none}
          bring={() => set({ at: 'import' })} checkup={none} bin={none} choose={(person) => set({ at: 'detail', who: person.id, coming: undefined })} />
      );
    case 'detail':
      return <Details key={friend.id} session={session} friend={friend} run={none} lock={none} touched={none} changed={(toast) => set({ toast })} copied={(toast) => set({ toast })}
        remove={none} move={none} badge={none} style={none} />;
    case 'add':
      return (
        <>
          <AddTabs on="add" go={(kind) => { if (kind === 'bring') set({ at: 'import' }); }} only={false} />
          <AddLogin session={session} rooms={rooms} initial={room} id={session.nextResidentId} sprite={wardrobe + 5} touched={none} save={arrived} opened={none} />
        </>
      );
    case 'settings':
      return <Choices {...{ world, set, session }} />;
    case 'fill':
      return <FillSteps world={world} />;
    case 'import':
      return <BringIn session={session} rooms={rooms} lock={none} touched={none} moved={none} restored={none} backup={() => set({ at: 'settings', group: 'safety' })}
        close={() => set({ at: session.rooms.some(({ theme }) => theme === labTheme) ? 'lab' : 'town' })} />;
  }
}

function Choices({ world, set, session }: Omit<Inner, 'friend'>) {
  return (
    <>
      <Fold title="Filling in passwords" text="Ready to help" icon="wand" tint={mint} open={false} toggle={() => set({ at: 'fill' })}>{null}</Fold>
      <Fold open={world.group === 'safety'} toggle={() => set({ group: world.group ? undefined : 'safety' })} title="Lock and backup" text="Keep your logins safe" icon="lock" tint="#CFE6FF">
        <Backup session={session} restored={none} />
        <Text style={ui.name}>Lock after leaving Harpoc</Text>
        <View style={[ui.row, { gap: 6 }]}>
          {['Right away', '1 minute', '5 minutes'].map((after) => (
            <Choice key={after} fill label={after} name={`Lock after leaving: ${after}`} on={after === '5 minutes'} onPress={none} />
          ))}
        </View>
        <TakeOut session={session} />
      </Fold>
      <Fold title="Sound and look" text="Make it cozy" icon="music" tint="#E4D8FF" open={false} toggle={none}>{null}</Fold>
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
          {!done && <Wide label={title} look="main" onPress={none} />}
        </View>
      ))}
    </>
  );
}

// A place as tall as a phone. The little one shows its upper rows, and that is where the made-up people sit.
const tall = (stageWidth * board.height) / board.width;
const person = Math.round((32 * stageWidth) / board.width);

function Actor({ friend, seat, from = 0, delay = 0, says, hug }: {
  friend: Friend; seat: Seat; from?: number; delay?: number; says?: string; hug?: boolean;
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
  const act = acting(undefined, seat.pose, walking || !!says);
  const left = (seat.x / 100) * stageWidth - person / 2, talking = !!says && !walking;
  return (
    <Animated.View style={[{ position: 'absolute', left, top: (seat.y / 100) * tall - person, zIndex: talking ? 200 : Math.round(seat.y) }, style]}>
      {talking && <View style={{ position: 'absolute', bottom: person - 2, left: Math.max(6, Math.min(stageWidth - 118, left + person / 2 - 56)) - left }}><Speech text={says} width={112} /></View>}
      <Sprite friend={friend} size={person} walking={walking} frame={walking ? frame : undefined} direction={walking ? from > 0 ? 'west' : 'east' : act.face} look={act.look} tuck={act.tuck} />
      {hug && <Text style={{ position: 'absolute', left: person / 2 - 11, top: person * 0.62, fontSize: 17 }}>🔑</Text>}
      {!friend.empty && !hasLogo(friend.badge) && !walking && !says && <View style={{ position: 'absolute', top: person, left: person / 2 - 60, width: 120, alignItems: 'center' }}><NamePlate name={friend.name} size={person} /></View>}
      {!friend.empty && !says && (
        <View style={{ position: 'absolute', left: person / 2 - 21, top: -34, transform: [{ scale: 0.7 }] }}><Badge mark={friend.badge} marker={friend.marker} /></View>
      )}
    </Animated.View>
  );
}

function Town({ world, session, set, busy }: { world: World; session: PretendSession; set: Set; busy: boolean }) {
  const { room, parade } = world;
  const rooms = session.rooms;
  const space = rooms[room] ?? rooms[0]!;
  const theme = lookOf(space.theme);
  const here = pagesOf(members(session.friends, room))[0]!, { seats } = placeOf(space.theme);
  const caller = world.coming !== undefined && here.find(({ id }) => id === session.person(world.coming!));
  const others = here.filter((friend) => friend !== caller);
  const scene = useMemo(() => <Scene theme={space.theme} width={stageWidth} height={tall} paused />, [space.theme]);
  return (
    // On its own, or the characters would stand in front of an open page.
    <View style={[StyleSheet.absoluteFill, { zIndex: 0, isolation: 'isolate' }]}>
      <Still.Provider value={busy}>
        <View style={{ position: 'absolute', left: 0, top: 0, width: stageWidth, height: tall }}>{scene}</View>
      </Still.Provider>
      {others.map((friend, i) => (
        <Actor key={friend.id + (parade ? 'p' : '')} friend={friend} seat={seats[spotOf(friend)]!} from={parade ? -260 : 0} delay={i * 260} />
      ))}
      {caller && !busy && (
        <Actor key={caller.id + 'c'} friend={caller} seat={seats[spotOf(caller)]!} from={200} hug={world.hug} says={world.hug ? 'It’s safe!' : 'Here I am!'} />
      )}
      <TopBar place={space.name} tint={theme.tint} shush={false} settings={() => set({ at: 'settings' })} places={none} lock={() => set({ at: 'locked' })} />
      <Menu lesson go={(to) => { if (to !== 'town') set({ at: to }); }} away={busy} bottom={0} />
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
        <Button label={world.brandNew ? 'Set up Harpoc' : 'Open Harpoc'} icon={world.brandNew ? 'lock' : 'fingerprint'} big tint={honey} onPress={none}>
          <Text style={[ui.name, { fontSize: 16, paddingBottom: 3 }]}>{world.brandNew ? 'Set up' : 'Open'}</Text>
        </Button>
      </View>
      <View style={{ position: 'absolute', left: 12, bottom: 14 }}>
        <Button label={world.brandNew ? 'I have a backup' : 'Use master password'} onPress={none}>
          <Text style={[ui.sub, { paddingHorizontal: 12 }]}>{world.brandNew ? 'I have a backup' : 'Use master password'}</Text>
        </Button>
      </View>
    </View>
  );
}
