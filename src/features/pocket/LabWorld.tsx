import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PixelRatio, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Image as Picture } from 'expo-image';
import { FilterMode, Image as PixelImage, MipmapMode, Path } from '@shopify/react-native-skia';
import type { CameraState } from '../../contracts/camera';
import type { Vector2 } from '../../contracts/world';
import { Canvas } from '../../ui/Canvas';
import { Arrive } from './Arrive';
import { play } from './audio';
import { doorBox, ExitDoor, Leaver, useLeaving } from './ExitDoor';
import { Figure } from './Figure';
import { Badge, BadgeMarker, Still, cream, hasLogo, honey, ink, mint, rose, ui } from './kit';
import { boundLab, furthest, inWorld, lookAt, onScreen, type LabView } from './labCamera';
import { useCrowd } from './labCrowd';
import { aimAt, doorGap, freeText, glimpse, sameAim, type Aim, type LabDoor } from './labDoors';
import { LabGuide, type GuideAim } from './LabGuide';
import { LabFront, LabPicture, type Waiting } from './LabPicture';
import type { LabPlan } from './labPlan';
import { labTips } from './labTips';
import { lab, labExit, labPlace, labScale, labStreetHeight, pipSpot, wayOut } from './maps/lab';
import type { Friend } from './model';
import { Burst } from './Motion';
import { Bubble } from './PipSays';
import { usePlaceViews, viewSize } from './placeViews';
import { useQuiet } from './QuietHours';
import { useEffectAt } from './Sakuga';
import { pixelOf } from './Scene';
import { Pip } from './Speech';

type Props = {
  friends: Friend[];
  plan: LabPlan;
  page: number;
  doors: LabDoor[];
  /** Kept while something else is on screen, so the lab looks the same afterwards. */
  camera: React.RefObject<CameraState | undefined>;
  showBadges: boolean;
  blocked: Record<number, number>;
  paused: boolean;
  /** Counts up each time someone is shown or the lab is opened. */
  focus: number;
  summon?: number;
  /** Whoever was opened last. They can be picked up at once. */
  picked?: number;
  guide: boolean;
  endGuide: () => void;
  /** Whoever is on the way out. */
  leaving: readonly Friend[];
  /** Pip asks whether they really go. */
  asking: boolean;
  left: (id: number) => void;
  onTap: (friend: Friend) => void;
  /** True once they moved. */
  onSend: (friend: Friend, room: number) => boolean;
  onBuild: (friend?: Friend) => void;
  onVisit: (room: number) => void;
  onExit: (friend: Friend) => void;
  onExitTap: () => void;
  onCarrying: (on: boolean) => void;
  width: number;
  height: number;
  bars: { top: number; bottom: number };
};
/** How a screen reader taps something that is part of the big picture. */
const press = (go: () => void) => ({ accessibilityActions: [{ name: 'activate' }], onAccessibilityAction: go });
/** In front of the exit door. */
const waitAt: [number, number] = [labExit[0] + 17, labExit[1] + 6];
type Touch = { from: Vector2; last: Vector2; at: number; speed: Vector2; camera: CameraState; moved: boolean; timer?: ReturnType<typeof setTimeout>; person?: Friend; span?: number; anchor?: Vector2 };

/**
 * Where everybody who was brought in waits: a lab that is bigger than the screen. Nobody walks here. Hold somebody and
 * carry them to a door to give them a home, or to the exit.
 */
export function LabWorld({
  friends, plan, page, doors, camera, showBadges, blocked, paused, focus, summon, picked, guide, endGuide, leaving, asking, left, onTap, onSend, onBuild, onVisit, onExit, onExitTap, onCarrying, width, height, bars,
}: Props) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const emit = useEffectAt();
  const density = PixelRatio.get();
  // One picture pixel of the lab is a whole number of screen pixels, so faces stay sharp.
  const unit = Math.max(1, Math.round(pixelOf(width, height) * density)) / density, size = 32 * unit;
  const world = useMemo(() => ({ width: lab.width * unit, height: lab.height * unit }), [unit]);
  const view: LabView = { world, width, height, ...bars };
  const place = labPlace(doors.length);
  const { out, away: gone, waiting, asked, stand } = useLeaving(friends, leaving, asking);
  const people = useMemo(() => friends.flatMap((friend): Waiting[] => {
    const stand = plan.get(friend.id);
    return stand?.page === page ? [{ friend, stand }] : [];
  }), [friends, plan, page]);
  const sheets = useCrowd(people.map(({ friend }) => friend));

  const [cam] = useState(() => new Animated.ValueXY());
  const [scale] = useState(() => new Animated.Value(1));
  const current = useRef<CameraState>({ zoom: 1, translation: { x: 0, y: 0 } });
  const [far, zoomedOut] = useState(false);
  const put = useCallback((next: CameraState) => {
    current.current = camera.current = next;
    cam.setValue(next.translation);
    scale.setValue(next.zoom);
    zoomedOut(next.zoom < 0.86);
  }, [cam, scale, camera]);
  const ride = useRef<Animated.CompositeAnimation>(undefined);
  /** Moves the camera there, or jumps when movement is off. */
  const glide = useCallback((to: CameraState, duration = 340) => {
    ride.current?.stop();
    if (still) return put(to);
    const from = current.current, part = new Animated.Value(0), mix = (a: number, b: number, t: number) => a + (b - a) * t;
    part.addListener(({ value }) => put({ zoom: mix(from.zoom, to.zoom, value),
      translation: { x: mix(from.translation.x, to.translation.x, value), y: mix(from.translation.y, to.translation.y, value) } }));
    ride.current = Animated.timing(part, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false, isInteraction: false });
    ride.current.start(() => part.removeAllListeners());
  }, [still, put]);
  useEffect(() => () => ride.current?.stop(), []);
  const whole = () => lookAt(view, { x: 0.5, y: 0.5 }, furthest(view));

  const latest = useRef({ view, people, doors });
  latest.current = { view, people, doors };
  // Opening the lab shows the doors first. Coming back to it shows what was there before.
  useEffect(() => put(camera.current ? boundLab(view, camera.current.zoom, camera.current.translation) : lookAt(view, { x: 0.5, y: 0 }, 1)),
    // Again on another screen size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [unit, width, height, bars.top, bars.bottom, put]);
  const called = summon === undefined ? undefined : people.find(({ friend }) => friend.id === summon)?.stand.spot;
  useEffect(() => {
    if (!called) return;
    const at = { x: called.x / lab.width, y: (called.y - 18) / lab.height }, seen = onScreen(view, current.current, at);
    // Whoever is in plain sight already doesn't move the whole lab.
    if (seen.x < 50 || seen.x > width - 50 || seen.y < bars.top + 40 || seen.y > height * 0.62 || current.current.zoom < 0.9) glide(lookAt(view, at, Math.max(1, current.current.zoom)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, summon]);

  // Somebody in the air is drawn over everything, where the finger is.
  const [air] = useState(() => new Animated.ValueXY());
  const [held, hold] = useState<Friend>();
  const [landing, land] = useState(false);
  const [shrink] = useState(() => new Animated.Value(1));
  const [over, setOver] = useState<Aim>();
  const aim = useRef<Aim>(undefined);
  const before = useRef<CameraState>(undefined);
  const carried = useRef<Friend>(undefined);
  const touch = useRef<Touch>(undefined);
  const [nudge, talk] = useState(0);
  const feel = (style: Haptics.ImpactFeedbackStyle) => { if (!still && !quiet) void Haptics.impactAsync(style).catch(() => {}); };

  const lift = (friend: Friend, finger: Vector2) => {
    carried.current = friend;
    shrink.setValue(1);
    air.setValue(finger);
    hold(friend);
    land(false);
    onCarrying(true);
    play('open');
    feel(Haptics.ImpactFeedbackStyle.Medium);
    // Far enough out to see every door.
    before.current = current.current;
    glide(whole());
  };
  /** Back to how the lab looked before somebody was lifted. */
  const back = () => {
    if (before.current) glide(before.current);
    before.current = undefined;
  };
  const putDown = (stay = false) => {
    carried.current = undefined;
    aim.current = undefined;
    setOver(undefined);
    hold(undefined);
    land(false);
    onCarrying(false);
    if (!stay) back();
  };
  const fly = (to: Vector2, size: number, stay = false) => {
    land(true);
    if (still) return putDown(stay);
    Animated.parallel([
      Animated.timing(air, { toValue: to, duration: 230, easing: Easing.inOut(Easing.quad), useNativeDriver: false, isInteraction: false }),
      Animated.timing(shrink, { toValue: size, duration: 230, easing: Easing.in(Easing.quad), useNativeDriver: false, isInteraction: false }),
    ]).start(() => putDown(stay));
  };
  const drop = () => {
    const friend = carried.current;
    if (!friend) return;
    const { view, doors } = latest.current, spot = plan.get(friend.id)?.spot, door = typeof aim.current === 'object' ? doors[aim.current.door] : undefined;
    const where = (x: number, y: number) => onScreen(view, current.current, { x: x / lab.width, y: (y - 14) / lab.height }), { zoom } = current.current;
    if (door?.room !== undefined && onSend(friend, door.room)) {
      const into = where(door.x, door.y);
      emit(into, 'ring');
      return fly(into, 0);
    }
    play('drop');
    // They wait at the exit until it is decided.
    if (aim.current === 'exit') {
      fly(where(...waitAt), zoom, true);
      stand(friend.id);
      return onExit(friend);
    }
    fly(spot ? where(spot.x, spot.y) : { x: width / 2, y: height / 2 }, zoom);
    if (door && door.room === undefined) onBuild(friend);
  };

  const personAt = (p: Vector2) => {
    const x = p.x * lab.width, y = p.y * lab.height;
    const near = latest.current.people.map(({ friend, stand: { spot } }) => ({ friend, off: Math.abs(spot.x - x), up: spot.y - y }))
      .filter(({ friend, off, up }) => off < 12.5 && up > -7 && up < 50 && !blocked[friend.id] && !gone.has(friend.id));
    return near.length ? near.reduce((a, b) => (Math.hypot(b.off, (b.up - 20) * 0.55) < Math.hypot(a.off, (a.up - 20) * 0.55) ? b : a)).friend : undefined;
  };
  const tapped = (p: Vector2) => {
    const x = p.x * lab.width, y = p.y * lab.height;
    if (Math.abs(x - pipSpot[0]) < 14 && y > pipSpot[1] - 34 && y < pipSpot[1] + 4) return talk((n) => n + 1);
    const friend = personAt(p);
    if (friend) return onTap(friend);
    const target = aimAt(latest.current.doors, p);
    if (target === 'exit') return onExitTap();
    const door = target && latest.current.doors[target.door];
    if (!door) return;
    play('tap');
    if (door.room === undefined) onBuild();
    else onVisit(door.room);
  };
  const letGo = () => {
    clearTimeout(touch.current?.timer);
    touch.current = undefined;
  };
  useEffect(() => () => clearTimeout(touch.current?.timer), []);
  // Whatever covers the lab ends what a finger was doing.
  useEffect(() => {
    if (!paused) return;
    letGo();
    if (carried.current && !landing) putDown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);
  const pinching = ({ nativeEvent: { touches } }: GestureResponderEvent) => {
    const now = touch.current, [a, b] = touches;
    if (!now || !a || !b || carried.current) return;
    clearTimeout(now.timer);
    const middle = { x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2 }, span = Math.max(1, Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY));
    if (!now.span) {
      now.moved = true;
      now.span = span;
      now.camera = current.current;
      now.anchor = { x: (middle.x - now.camera.translation.x) / now.camera.zoom, y: (middle.y - now.camera.translation.y) / now.camera.zoom };
      return;
    }
    const { zoom } = boundLab(view, (now.camera.zoom * span) / now.span, { x: 0, y: 0 });
    put(boundLab(view, zoom, { x: middle.x - now.anchor!.x * zoom, y: middle.y - now.anchor!.y * zoom }));
  };

  // The camera goes along with whoever leaves, and back once they are through or stay after all.
  const lead = leaving.find(({ id }) => plan.get(id)?.page === page), leader = lead?.id;
  useEffect(() => {
    if (leader === undefined) {
      if (!asked && !carried.current) back();
      return;
    }
    before.current ??= current.current;
    const from = leader === waiting ? undefined : plan.get(leader)?.spot, [x, y] = from ? [from.x, from.y] : waitAt;
    const room = Math.min((view.width - 90) / ((Math.abs(x - labExit[0]) + 1) * unit), (view.height - bars.top - bars.bottom - 130) / ((Math.abs(y - labExit[1]) + 1) * unit));
    glide(lookAt(view, { x: (x + labExit[0]) / 2 / lab.width, y: ((y + labExit[1]) / 2 - 20) / lab.height }, Math.max(furthest(view), Math.min(1.35, room))), 520);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leader, asked]);

  const live = !still && !paused;
  const shown = useMemo(() => people.filter(({ friend }) => friend !== held && !gone.has(friend.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [people, held, leaving, asked]);
  const door = typeof over === 'object' ? doors[over.door] : undefined;
  const chosen = held || picked === undefined || blocked[picked] ? undefined : shown.find(({ friend }) => friend.id === picked);
  const [going, near] = useState(false);
  const opened = useCallback(() => {
    near(true);
    setTimeout(() => near(false), 760);
  }, []);
  const [aimed, look] = useState<GuideAim>();
  const seeing = useCallback((next: GuideAim | undefined, below: number) => {
    look(next);
    const { view, people } = latest.current, clear = { ...view, bottom: Math.max(view.bottom, below) };
    if (!next) return;
    const first = people[0]?.stand.spot;
    glide(next === 'all' ? lookAt(clear, { x: 0.5, y: 0.5 }, furthest(clear))
      : next === 'someone' && first ? lookAt(clear, { x: first.x / lab.width, y: (first.y - 20) / lab.height }, 1.3)
        : next === 'way out' ? lookAt(clear, { x: labExit[0] / lab.width, y: (labExit[1] - 20) / lab.height }, 1.2)
          : lookAt(clear, { x: 0.5, y: 0.1 }, Math.max(furthest(view), Math.min(1, view.width / view.world.width))), 460);
  }, [glide]);
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: '#4A3540', overflow: 'hidden' }]}
      onStartShouldSetResponder={() => !paused && !guide}
      onResponderTerminationRequest={() => !carried.current}
      onResponderGrant={(e) => {
        const { pageX, pageY } = e.nativeEvent, from = { x: pageX, y: pageY };
        if (landing) return;
        ride.current?.stop();
        const person = personAt(inWorld(view, current.current, from));
        const now: Touch = { from, last: from, at: Date.now(), speed: { x: 0, y: 0 }, camera: current.current, moved: false, person };
        touch.current = now;
        if (person) now.timer = setTimeout(() => {
          if (touch.current === now && !now.moved) lift(person, now.last);
        }, 230);
        if (e.nativeEvent.touches.length > 1) pinching(e);
      }}
      onResponderStart={(e) => { if (e.nativeEvent.touches.length > 1) pinching(e); }}
      onResponderMove={(e) => {
        const now = touch.current, { pageX, pageY, touches } = e.nativeEvent;
        if (!now) return;
        if (carried.current) {
          now.last = { x: pageX, y: pageY };
          air.setValue(now.last);
          const next = aimAt(doors, inWorld(view, current.current, now.last));
          if (sameAim(next, aim.current)) return;
          aim.current = next;
          setOver(next);
          if (next) feel(Haptics.ImpactFeedbackStyle.Light);
          // Small enough to see the door behind them.
          if (!still) Animated.timing(shrink, { toValue: next ? 0.68 : 1, duration: 130, useNativeDriver: false, isInteraction: false }).start();
          return;
        }
        if (touches.length > 1) return pinching(e);
        if (now.span) return;
        const time = Date.now(), ms = Math.max(1, time - now.at);
        now.speed = { x: (pageX - now.last.x) / ms, y: (pageY - now.last.y) / ms };
        now.last = { x: pageX, y: pageY };
        now.at = time;
        const dx = pageX - now.from.x, dy = pageY - now.from.y;
        if (!now.moved) {
          if (Math.hypot(dx, dy) < 9) return;
          now.moved = true;
          clearTimeout(now.timer);
          if (now.person && now.person.id === picked) return lift(now.person, now.last);
        }
        put(boundLab(view, now.camera.zoom, { x: now.camera.translation.x + dx, y: now.camera.translation.y + dy }));
      }}
      onResponderTerminate={() => {
        letGo();
        if (carried.current && !landing) putDown();
      }}
      onResponderRelease={() => {
        const now = touch.current;
        letGo();
        if (carried.current) return drop();
        if (!now) return;
        if (!now.moved) return tapped(inWorld(view, current.current, now.from));
        // It rolls on a little, like a map.
        const { translation, zoom } = current.current;
        if (!now.span && Date.now() - now.at < 60 && Math.hypot(now.speed.x, now.speed.y) > 0.3)
          glide(boundLab(view, zoom, { x: translation.x + now.speed.x * 170, y: translation.y + now.speed.y * 170 }), 460);
      }}
    >
      <Animated.View style={{ width: world.width, height: world.height, transformOrigin: 'top left', transform: [...cam.getTranslateTransform(), { scale }], isolation: 'isolate' }}>
        <LabFront width={world.width} height={labStreetHeight * unit} top={world.height} />
        <LabPicture place={place} {...world} unit={unit} doors={doors} over={over} people={shown} sheets={sheets} picked={chosen?.friend.id} live={live} calm={quiet} />
        {doors.map((one, i) => <DoorSign key={i} door={one} unit={unit} room={doorGap(doors)} far={far} go={() => (one.room === undefined ? onBuild() : onVisit(one.room))} />)}
        <View pointerEvents="none" accessible accessibilityRole="button" accessibilityLabel="Exit door" {...press(onExitTap)} style={doorBox(labExit, unit)}><ExitDoor open={over === 'exit' || going || aimed === 'way out'} unit={unit} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', left: pipSpot[0] * unit - size / 2, top: pipSpot[1] * unit - size }}>
          <Pip size={size} hold={!live} act={!people.length ? 'cheer' : guide ? 'point' : undefined} />
        </View>
        {shown.map(({ friend, stand: { spot } }) => (
          <Tag key={friend.id} friend={friend} x={spot.x * unit} y={spot.y * unit} size={size} shown={showBadges} seconds={blocked[friend.id] ?? 0} tap={onTap}
            faint={!!chosen && Math.abs(spot.x - chosen.stand.spot.x) < 21 && spot.y - chosen.stand.spot.y > 12 && spot.y - chosen.stand.spot.y < 54} />
        ))}
        {chosen && <Arrow key={chosen.friend.id} x={chosen.stand.spot.x * unit} y={(chosen.stand.spot.y - (showBadges ? 51 : 34)) * unit} />}
        {called && !still && !quiet && <View key={focus} pointerEvents="none" style={{ position: 'absolute', left: called.x * unit, top: (called.y - 16) * unit }}><Burst /></View>}
        {out.map((friend, i) => {
          const from = plan.get(friend.id);
          if (friend === held) return null;
          return from?.page === page
            ? <Leaver key={friend.id} friend={friend} way={friend.id === waiting ? [waitAt, ...wayOut(waitAt).slice(1)] : wayOut([from.spot.x, from.spot.y])} waiting={!leaving.includes(friend)} delay={i * 320} size={size} {...world} scale={labScale} paused={paused} near={opened} done={left} />
            : <Missed key={friend.id} done={() => left(friend.id)} />;
        })}
        {!guide && <Tips unit={unit} far={far} quiet={quiet} nudge={nudge} on={!paused && !landing} texts={labTips({ left: people.length, picked: !!chosen, carrying: !!held, over, doors })} held={!!held} />}
        {guide && aimed && <Pointer aim={aimed} unit={unit} size={size} first={people[0]} door={doors[0]} />}
      </Animated.View>
      {held && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -size / 2, top: -size * 0.56 - 4, width: size, height: size, transform: [...air.getTranslateTransform(), { scale: shrink }] }}>
          <Dangling friend={held} size={size} live={live && !landing} />
        </Animated.View>
      )}
      {door && !landing && <DoorCard key={door.name} door={door} width={width} height={height} low={(door.y / lab.height) < 0.5} />}
      {guide && <LabGuide look={seeing} done={() => { look(undefined); endGuide(); }} bottom={bars.bottom} />}
    </View>
  );
}

/** Nobody saw them on this page, so there is nothing to wait for. */
function Missed({ done }: { done: () => void }) {
  useEffect(done, []);
  return null;
}

/** Name and free characters over a door. Bigger letters while the whole lab is in view. */
export const DoorSign = memo(function DoorSign({ door, unit, room, far, go }: {
  door: LabDoor; unit: number;
  /** From one door to the next, in picture pixels. */
  room: number;
  far: boolean; go: () => void;
}) {
  const wide = room * unit, build = door.room === undefined, text = far ? 14.5 : 11;
  return (
    <View pointerEvents="none" accessible accessibilityRole="button" {...press(go)}
      accessibilityLabel={build ? 'Door to a new place' : `Door to ${door.name}, ${freeText(door.free)}`}
      style={{ position: 'absolute', left: door.x * unit - wide / 2, width: wide, bottom: lab.height * unit - (door.y - 45.5) * unit, alignItems: 'center' }}>
      <Text allowFontScaling={false} numberOfLines={2} textBreakStrategy="balanced" style={{ fontFamily: 'Round', fontSize: text, lineHeight: text * 1.14, textAlign: 'center', color: '#FFF6E2' }}>
        {far ? door.name : `${door.mark} ${door.name}`}
      </Text>
      {!build && (
        <Text allowFontScaling={false} style={{ fontFamily: 'Round', fontSize: text - 1, lineHeight: text + 3, marginTop: 1, paddingHorizontal: 6, borderRadius: 7, overflow: 'hidden', color: ink, backgroundColor: door.free ? mint : rose }}>
          {freeText(door.free)}
        </Text>
      )}
    </View>
  );
});

/** What somebody looks after, over their head. Without a logo it is the name, because a crowd of plain icons says nothing. */
export const Tag = memo(function Tag({ friend, x, y, size, shown, seconds, tap, faint }: {
  friend: Friend; x: number; y: number; size: number; shown: boolean; seconds: number; tap: (friend: Friend) => void;
  /** In front of whoever is picked. */
  faint: boolean;
}) {
  const still = useContext(Still);
  const separate = !!friend.head && friend.head === friend.badge, icon = (size * 0.52) / 42;
  return (
    <View pointerEvents="none" accessible accessibilityRole="button" accessibilityState={{ disabled: seconds > 0 }} {...press(() => { if (!seconds) tap(friend); })}
      accessibilityLabel={friend.name + (friend.identity ? ', ' + friend.identity : '') + (seconds ? `, resting in ${seconds} seconds` : '')}
      style={{ position: 'absolute', left: x - size / 2, top: y - size * 1.5, width: size, height: size * 1.5, alignItems: 'center', zIndex: Math.round(y) }}>
      {friend.head && (
        <Picture source={{ uri: friend.head }} contentFit="cover" autoplay={!still}
          style={{ position: 'absolute', width: size * 0.46, height: size * 0.46, left: size * 0.27, top: size * 0.79, borderRadius: size * 0.13, borderWidth: 1, borderColor: '#352D4B', backgroundColor: '#FFF7E9' }} />
      )}
      <View style={{ position: 'absolute', bottom: size - 1, alignItems: 'center', opacity: faint ? 0.28 : 1 }}>
        {seconds > 0 ? <Text style={[ui.name, { fontSize: 12, backgroundColor: '#FFF1CA', borderRadius: 8, paddingHorizontal: 4 }]}>💨 {seconds}s</Text>
          : !shown ? null
            : separate ? <BadgeMarker marker={friend.marker} />
              : hasLogo(friend.badge) ? <View style={{ transformOrigin: 'bottom', transform: [{ scale: icon }] }}><Badge mark={friend.badge} marker={friend.marker} /></View>
                : <Text allowFontScaling={false} numberOfLines={1} style={{ maxWidth: size * 0.74, fontFamily: 'Round', fontSize: Math.max(9, size * 0.155), lineHeight: Math.max(13, size * 0.23), color: ink, backgroundColor: cream,
                  borderWidth: 1.2, borderColor: ink, borderRadius: 6, paddingHorizontal: 4, overflow: 'hidden', includeFontPadding: false }}>{friend.name}</Text>}
      </View>
    </View>
  );
});

/** Over whoever is picked. */
export function Arrow({ x, y }: { x: number; y: number }) {
  const still = useContext(Still);
  const [bob] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (still) return;
    const to = (toValue: number) => Animated.timing(bob, { toValue, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: true, isInteraction: false });
    const loop = Animated.loop(Animated.sequence([to(-5), to(0)]));
    loop.start();
    return () => loop.stop();
  }, [still, bob]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - 11, top: y - 18, zIndex: 3000, transform: [{ translateY: bob }] }}>
      <Canvas style={{ width: 22, height: 19 }}>
        <Path path="M4 2H18L11 16Z" color={honey} />
        <Path path="M4 2H18L11 16Z" color={ink} style="stroke" strokeWidth={2.2} strokeJoin="round" />
      </Canvas>
    </Animated.View>
  );
}

/** Somebody held by the collar, kicking a little. */
export function Dangling({ friend, size, live }: { friend: Friend; size: number; live: boolean }) {
  const [kick] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!live) return;
    const to = (toValue: number) => Animated.timing(kick, { toValue, duration: 110, useNativeDriver: true, isInteraction: false });
    const loop = Animated.loop(Animated.sequence([to(1), to(-1)]), { iterations: -1, resetBeforeIteration: false });
    loop.start();
    return () => { loop.stop(); kick.setValue(0); };
  }, [live, kick]);
  const icon = (size * 0.55) / 42;
  return (
    <>
      <Animated.View style={{ transformOrigin: 'top', transform: [{ scale: 1.1 }, { rotate: kick.interpolate({ inputRange: [-1, 1], outputRange: ['-8deg', '8deg'] }) }] }}>
        <Figure friend={friend} size={size} act={{ look: 'walk', face: 'south', tuck: 0, pace: 70 }} turn={0} active={live} />
      </Animated.View>
      <View style={{ position: 'absolute', bottom: size + 4, left: size / 2 - 60, width: 120, alignItems: 'center' }}>
        {hasLogo(friend.badge) ? <View style={{ transformOrigin: 'bottom', transform: [{ scale: icon }] }}><Badge mark={friend.badge} marker={friend.marker} /></View>
          : <Text numberOfLines={1} style={[ui.name, { fontSize: 13, color: ink, backgroundColor: cream, borderWidth: 1.5, borderColor: ink, borderRadius: 8, paddingHorizontal: 7, overflow: 'hidden' }]}>{friend.name}</Text>}
      </View>
    </>
  );
}

/** The place behind the door somebody is held over, big enough to recognise. */
function DoorCard({ door, width, height, low }: { door: LabDoor; width: number; height: number; low: boolean }) {
  const views = usePlaceViews(door.theme === undefined ? nowhere : [door.theme]), view = door.theme === undefined ? undefined : views.get(door.theme);
  const wide = Math.min(224, width * 0.56), tall = Math.min(wide * 1.12, height * 0.32), part = glimpse(wide, tall, 0.94), zoom = wide / part.width;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center', ...(low ? { top: height * 0.4 } : { top: height * 0.12 }) }}>
      <Arrive from={18} zoom={0.8} bounce={{ damping: 15, stiffness: 260 }}>
        <View accessibilityLiveRegion="polite" style={{ borderRadius: 20, borderWidth: 2.5, borderBottomWidth: 6, borderColor: ink, backgroundColor: cream, overflow: 'hidden' }}>
          {view ? (
            <Canvas style={{ width: wide, height: tall }}>
              <PixelImage image={view} fit="fill" x={-part.x * zoom} y={-part.y * zoom} width={(viewSize.width / 2) * zoom} height={(viewSize.height / 2) * zoom} sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.Linear }} />
            </Canvas>
          ) : <View style={[ui.center, { width: wide, height: 72, backgroundColor: door.tint }]}><Text style={{ fontSize: 34 }}>{door.mark}</Text></View>}
          <View style={[ui.row, { width: wide, gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 2, borderColor: ink }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[ui.name, ui.fill, { fontSize: 18 }]}>{door.name}</Text>
            {door.room !== undefined && <Text style={[ui.name, { fontSize: 14, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9, overflow: 'hidden', backgroundColor: door.free ? mint : rose }]}>{freeText(door.free)}</Text>}
          </View>
        </View>
      </Arrive>
    </View>
  );
}
const nowhere: number[] = [];

/** Pip on his platform. He has something to say now and then, at once while somebody is carried, and when he is tapped. */
function Tips({ texts, held, on, quiet, unit, far, nudge }: { texts: string[]; held: boolean; on: boolean; quiet: boolean; unit: number; far: boolean; nudge: number }) {
  const [at, next] = useState(0);
  const [shown, show] = useState(false);
  const first = texts[0];
  useEffect(() => { next(0); if (on) show(true); }, [first, on]);
  useEffect(() => { if (nudge) { next((n) => n + 1); show(true); } }, [nudge]);
  useEffect(() => {
    if (!on || held) return;
    const timer = setTimeout(() => {
      if (!shown) next((n) => n + 1);
      show(!shown);
    }, shown ? 6200 : quiet ? 40_000 : 7000);
    return () => clearTimeout(timer);
  }, [shown, on, held, quiet, at]);
  if (!shown || !on) return null;
  const wide = far ? 236 : 176, text = texts[at % texts.length]!;
  return (
    <View key={text} pointerEvents="none" style={{ position: 'absolute', zIndex: 3200, left: pipSpot[0] * unit - wide / 2, bottom: (lab.height - pipSpot[1] + 29) * unit, width: wide }}>
      <Arrive from={8} zoom={0.7} bounce={{ damping: 14, stiffness: 240 }}>
        <Bubble tail="down" tailAt={0.5} style={{ paddingTop: 7, paddingBottom: 19, paddingHorizontal: 11 }}>
          <Text accessibilityLiveRegion="polite" textBreakStrategy="balanced" style={[ui.name, { fontSize: far ? 18 : 13.5, lineHeight: far ? 22 : 17, textAlign: 'center' }]}>{text}</Text>
        </Bubble>
      </Arrive>
    </View>
  );
}

/** What Pip is talking about in the guide: a glow around it, and for the doors somebody who shows how it goes. */
function Pointer({ aim, unit, size, first, door }: { aim: GuideAim; unit: number; size: number; first?: Waiting; door?: LabDoor }) {
  const still = useContext(Still);
  const [pulse] = useState(() => new Animated.Value(0));
  const [trip] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (still) return;
    const to = (toValue: number) => Animated.timing(pulse, { toValue, duration: 620, easing: Easing.inOut(Easing.quad), useNativeDriver: true, isInteraction: false });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, [still, pulse]);
  const carry = aim === 'doors' && !still && !!first && !!door;
  useEffect(() => {
    if (!carry) return;
    const run = Animated.loop(Animated.sequence([
      Animated.delay(700), Animated.timing(trip, { toValue: 1, duration: 1250, easing: Easing.inOut(Easing.quad), useNativeDriver: true, isInteraction: false }), Animated.delay(500),
    ]));
    run.start();
    return () => { run.stop(); trip.setValue(0); };
  }, [carry, trip]);
  const spot = first?.stand.spot;
  const box = aim === 'someone' && spot ? { left: spot.x - 16, top: spot.y - 53, width: 32, height: 60 }
    : aim === 'way out' ? { left: labExit[0] - 18, top: labExit[1] - 54, width: 36, height: 60 }
      : aim === 'doors' ? { left: 5, top: 22.5, width: 310, height: 48 } : aim === 'free' ? { left: 5, top: -7, width: 310, height: 31 } : undefined;
  return (
    <>
      {box && <Animated.View pointerEvents="none" style={{ position: 'absolute', zIndex: 3300, left: box.left * unit, top: box.top * unit, width: box.width * unit, height: box.height * unit, borderRadius: 16, borderWidth: 4, borderColor: honey,
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) }] }} />}
      {carry && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', zIndex: 3400, left: spot!.x * unit - size / 2, top: spot!.y * unit - size, width: size, height: size,
          opacity: trip.interpolate({ inputRange: [0, 0.86, 1], outputRange: [1, 1, 0] }),
          transform: [{ translateX: trip.interpolate({ inputRange: [0, 1], outputRange: [0, (door!.x - spot!.x) * unit] }) }, { translateY: trip.interpolate({ inputRange: [0, 1], outputRange: [0, (door!.y - 6 - spot!.y) * unit] }) },
            { scale: trip.interpolate({ inputRange: [0, 0.86, 1], outputRange: [1.1, 1.1, 0.5] }) }] }}>
          <Dangling friend={first!.friend} size={size} live />
          <View style={{ position: 'absolute', left: size * 0.5, top: size * 0.5 }}><Hand /></View>
        </Animated.View>
      )}
    </>
  );
}

const hand = 'M20 44C13 39 8 33 5 28C3 24 8 21 11 25L15 29V7C15 1 23 1 23 7V21C24 18 30 18 30 22C32 19 37 20 37 24C39 22 43 23 43 27V35C43 41 40 45 37 48H22Z';
const Hand = () => (
  <Canvas style={{ width: 48, height: 52 }}>
    <Path path={hand} color="#FFE1C4" />
    <Path path={hand} color={ink} style="stroke" strokeWidth={2.6} strokeJoin="round" />
  </Canvas>
);
