import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, PixelRatio, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import type { Direction, Vector2 } from '../../contracts/world';
import { boundCamera, pinchCamera, pinchStart } from './camera';
import { reaction } from './conversations';
import { useDirector } from './director';
import { duets } from './duets';
import { arrow, EdgePreview, useTravel } from './EdgeTravel';
import { doorBox, ExitDoor, Leaver, useLeaving } from './ExitDoor';
import { Still, cream, honey, ink, ui } from './kit';
import { places } from './maps';
import { board, spot } from './maps/board';
import type { Friend } from './model';
import { Burst } from './Motion';
import { spotOf, useGifts, useNeighbours } from './neighbours';
import { layer, Passersby, Traffic } from './Passing';
import { Crowd } from './player';
import { useQuiet } from './QuietHours';
import { GamePress as Pressable, useEffectAt } from './Sakuga';
import { Beyond, pixelOf, Scene } from './Scene';
import { doorsOf, edgeAt, exitOf, fitPlace, landing, overExit, throughExit, wayToExit } from './screen';
import { ShowTime } from './ShowTime';
import { CloseUp } from './Sprite';
import { Taken } from './Taken';
import { Walker } from './Walker';

export type Door = { name: string; mark: string };
type Props = {
  theme: number;
  friends: Friend[];
  showBadges: boolean;
  enter: React.RefObject<Direction | undefined>;
  // Counts up each time someone is shown or a place is opened.
  focus: number;
  zoom: React.RefObject<number>;
  // Whoever was asked for. They wave from their own spot.
  summon?: number;
  blocked: Record<number, number>;
  paused: boolean;
  onExit: (friend: Friend) => void;
  onExitTap: () => void;
  // Whoever is on the way to the exit door. `left` is called once they are through.
  leaving: readonly Friend[];
  /** Pip asks whether they really go. */
  asking: boolean;
  left: (id: number) => void;
  onTap: (friend: Friend) => void;
  onSeat: (friend: Friend, spot: number) => void;
  onMove: (friend: Friend, dir: Direction) => void;
  onGo: (dir: Direction) => void;
  // Somebody is in the air, so the bars make room.
  onCarrying: (on: boolean) => void;
  // What is next to this place, or to this page of it.
  doors: Partial<Record<Direction, Door>>;
  // Another page of the same place is no place to carry somebody to.
  open: (dir: Direction) => boolean;
  width: number;
  height: number;
  // How far the bars reach into the screen.
  bars: { top: number; bottom: number };
};
const directions: Direction[] = ['west', 'east', 'north', 'south'];

/** One place, as big as the screen, with everyone at a spot of their own. */
export function PocketWorld({
  theme, friends, showBadges, enter, focus, zoom, summon, blocked, paused, onExit, onExitTap, leaving, asking, left: out, onTap, onSeat, onMove, onGo, onCarrying, doors, open, width: across, height: screen, bars,
}: Props) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const place = places[theme]!;
  const { left, top, width, height } = fitPlace(across, screen, bars.top, bars.bottom);
  const density = PixelRatio.get();
  // Every picture pixel of a person is a whole number of screen pixels, so faces stay sharp.
  const size = (32 * Math.max(1, Math.round(pixelOf(width, height) * density))) / density;
  const [closeUp, detail] = useState(zoom.current > 1.04);
  const [cam] = useState(() => new Animated.ValueXY());
  const [scale] = useState(() => new Animated.Value(zoom.current));
  const current = useRef({ x: 0, y: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const pinch = useRef<ReturnType<typeof pinchStart> | undefined>(undefined);
  const emit = useEffectAt();
  const travel = useTravel(width, height, paused, enter, onGo, (dir) => !!doors[dir]);
  const [crowd] = useState(() => new Crowd());
  const [dragging, lift] = useState<number>();
  const [target, aim] = useState<number>();
  // Somebody is held over the exit door, or walks through it.
  const [leaves, hover] = useState(false);
  const [going, swing] = useState(false);
  const [toys, play] = useState<ReadonlySet<string>>(new Set());
  const ride = useCallback((toy: string, on: boolean) => play((old) => {
    const next = new Set(old);
    if (on) next.add(toy);
    else next.delete(toy);
    return next;
  }), []);
  const near = useCallback(() => {
    swing(true);
    setTimeout(() => swing(false), 760);
  }, []);
  const { out: walkers, away: gone, waiting, stand } = useLeaving(friends, leaving, asking);
  const rested = friends.filter(({ id }) => !blocked[id] && !gone.has(id));
  const live = !paused && !still && dragging === undefined && summon === undefined;
  const { duo, talk, met } = useNeighbours(place, rested, crowd, live, quiet);
  const { gift, given, hand, done } = useGifts(place, rested, crowd, live && !quiet);
  const { show, over } = useDirector(place, rested, crowd, live && !quiet);
  useEffect(() => { if (quiet || still) over(); }, [quiet, still, over]);

  const pan = useCallback((x: number, y: number) => {
    const camera = boundCamera({ width, height }, zoom.current, { x, y });
    zoom.current = camera.zoom;
    detail(camera.zoom > 1.04);
    scale.setValue(camera.zoom);
    current.current = camera.translation;
    cam.setValue(camera.translation);
  }, [width, height, zoom, scale, cam]);
  const called = summon === undefined ? undefined : friends.find(({ id }) => id === summon);
  const seat = called && place.seats[spotOf(called)]!;
  useEffect(() => {
    const p = seat ?? spot(board.width / 2, board.height / 2), z = zoom.current;
    pan(width / 2 - (p.x / 100) * width * z, height / 2 - (p.y / 100) * height * z);
  }, [pan, focus]);

  const setDragging = useCallback((id: number | undefined) => {
    lift(id);
    aim(undefined);
    hover(false);
    onCarrying(id !== undefined);
  }, [onCarrying]);
  const onEdge = useCallback((dx: number, dy: number) => {
    const old = current.current;
    pan(old.x + dx, old.y + dy);
    return { x: old.x - current.current.x, y: old.y - current.current.y };
  }, [pan]);
  // The door is told by the finger, because the bars may have moved the place a little.
  const atExit = useCallback((finger: Vector2) => {
    const { x, y } = current.current;
    return overExit(place, { x: (finger.x - left - x) / zoom.current / width, y: (finger.y - top - y) / zoom.current / height });
  }, [place, left, top, width, height, zoom]);
  const onCarry = useCallback((p: Vector2, finger: Vector2) => {
    const out = atExit(finger);
    hover(out);
    aim(out || edgeAt(finger, across, screen) ? undefined : landing(place, p));
  }, [place, across, screen, atExit]);
  // Kept up to date without giving every character something new to compare.
  const latest = useRef({ onExit, onMove, onSeat, onTap, open });
  latest.current = { onExit, onMove, onSeat, onTap, open };
  const onDrop = useCallback((friend: Friend, p: Vector2, finger: Vector2) => {
    const { onExit, onMove, onSeat, open } = latest.current;
    if (atExit(finger)) {
      stand(friend.id);
      return onExit(friend);
    }
    const dir = edgeAt(finger, across, screen);
    if (dir && open(dir)) return onMove(friend, dir);
    const next = landing(place, p);
    if (next !== undefined && next !== spotOf(friend)) onSeat(friend, next);
  }, [place, across, screen, atExit, stand]);
  const tap = useCallback((friend: Friend) => latest.current.onTap(friend), []);

  function beginPinch({ nativeEvent: { touches } }: GestureResponderEvent) {
    if (touches.length < 2 || pinch.current) return;
    travel.reset();
    const [a, b] = touches;
    pinch.current = pinchStart({ zoom: zoom.current, translation: current.current }, { x: a!.pageX - left, y: a!.pageY - top }, { x: b!.pageX - left, y: b!.pageY - top });
  }
  const pixel = pixelOf(width, height), door = exitOf(place);
  const at = doorsOf(place), unit = { x: width / board.width, y: height / board.height };
  const aimed = target !== undefined && dragging !== undefined ? place.seats[target] : undefined;
  const shared = duo?.on ? duo : undefined;
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: place.indoor ? '#4A3540' : place.ground }]}
      onStartShouldSetResponderCapture={(e) => e.nativeEvent.touches.length >= 2}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => {
        const { pageX, pageY } = e.nativeEvent;
        travel.begin();
        origin.current = { x: pageX - current.current.x, y: pageY - current.current.y };
        beginPinch(e);
      }}
      onResponderStart={beginPinch}
      onResponderMove={(e) => {
        const { touches, pageX, pageY } = e.nativeEvent;
        if (touches.length >= 2) {
          beginPinch(e);
          const [a, b] = touches;
          const next = pinchCamera({ width, height }, pinch.current!, { x: a!.pageX - left, y: a!.pageY - top }, { x: b!.pageX - left, y: b!.pageY - top });
          zoom.current = next.zoom;
          pan(next.translation.x, next.translation.y);
        } else if (!pinch.current) {
          const x = pageX - origin.current.x, y = pageY - origin.current.y;
          pan(x, y);
          // What the place can't follow any more leads out of it.
          travel.track({ x: x - current.current.x, y: y - current.current.y });
        }
      }}
      onResponderTerminate={() => {
        travel.reset();
        pinch.current = undefined;
      }}
      onResponderRelease={() => {
        const start = pinch.current;
        pinch.current = undefined;
        if (!start) return travel.release();
        travel.reset();
        if (!still && Math.abs(start.zoom - zoom.current) > 0.05)
          emit({ x: left + current.current.x + start.anchor.x * zoom.current, y: top + current.current.y + start.anchor.y * zoom.current }, 'ring');
      }}
    >
      <Taken.Provider value={toys}>
        <Animated.View style={[{ position: 'absolute', left, top, width, height }, travel.style]}>
          <Animated.View style={{ width, height, transformOrigin: 'top left', transform: [...cam.getTranslateTransform(), { scale }] }}>
            <Beyond key={'beyond' + theme} theme={theme} width={width} height={height} top={top} bottom={screen - top - height} side={left} />
            <Scene theme={theme} width={width} height={height} paused={paused} />
            <CloseUp.Provider value={closeUp}>
              <Traffic place={place} crowd={crowd} width={width} height={height} paused={paused} />
              <Passersby place={place} theme={theme} friends={friends} crowd={crowd} width={width} height={height} size={size} paused={paused} gift={gift} hand={hand} done={done} />
              {seat && !still && !quiet && (
                <View pointerEvents="none" style={{ position: 'absolute', zIndex: 0, left: (seat.x / 100) * width, top: (seat.y / 100) * height - size / 2 }}>
                  <Burst key={focus + '-' + summon} />
                </View>
              )}
              {aimed && (
                <View pointerEvents="none" style={{ position: 'absolute', zIndex: layer.dim, left: (aimed.x / 100) * width - size * 0.5, top: (aimed.y / 100) * height - size * 0.3, width: size, height: size * 0.46,
                  borderRadius: size, borderWidth: 3, borderColor: ink, backgroundColor: honey + 'CC' }} />
              )}
              <Pressable accessibilityRole="button" accessibilityLabel="Exit door" onPress={onExitTap} spark={false}
                style={{ ...doorBox([door[0] * unit.x / pixel, door[1] * unit.y / pixel], pixel), zIndex: Math.round((door[1] / board.height) * 1000) - 4 }}>
                <ExitDoor open={leaves || going} unit={pixel} />
              </Pressable>
              {walkers.map((friend, i) => {
                const seat = friends.some(({ id }) => id === friend.id) ? place.seats[spotOf(friend)] : undefined;
                return seat ? <Leaver key={friend.id} friend={friend} way={friend.id === waiting ? throughExit(place) : wayToExit(place, seat)} waiting={!leaving.includes(friend)} delay={i * 320} size={size} width={width} height={height} paused={paused} near={near} done={out} /> : null;
              })}
              {friends.map((friend) => {
                if (gone.has(friend.id)) return null;
                const { id } = friend, mine = shared && (id === shared.a || id === shared.b);
                const other = shared ? (shared.a === id ? shared.b : shared.a) : talk && (talk.a === id ? talk.b : talk.a);
                const part = show?.parts.get(id), meeting = duo?.spots[id];
                return (
                  <Walker
                    key={id}
                    friend={friend}
                    place={place}
                    seat={place.seats[spotOf(friend)]!}
                    crowd={crowd}
                    width={width}
                    height={height}
                    size={size}
                    zoom={zoom}
                    camera={current}
                    edge={left}
                    showBadges={showBadges}
                    seconds={blocked[id] ?? 0}
                    paused={paused}
                    called={id === summon ? focus + 1 : 0}
                    chat={live ? reaction(talk, id)?.split(quiet ? ' ' : '\n')[0] : undefined}
                    duet={mine ? { beats: duets[shared.index]![id === shared.a ? 'a' : 'b'], turn: shared.turn } : given?.id === id ? given : undefined}
                    peer={mine || talk?.a === id || talk?.b === id ? crowd.get(other!)?.point : undefined}
                    cue={part && { steps: part, turn: show!.turn }}
                    meet={meeting && { ...meeting, turn: duo!.turn }}
                    met={met}
                    drag={dragging === id}
                    setDragging={setDragging}
                    onCarry={onCarry}
                    onDrop={onDrop}
                    onEdge={onEdge}
                    onTap={tap}
                    ride={ride}
                  />
                );
              })}
              {show && <ShowTime key={show.turn} show={show} width={width} height={height} paused={paused} over={over} />}
            </CloseUp.Provider>
            {directions.map((dir) => {
              const door = doors[dir];
              if (!door || (dragging !== undefined && !open(dir))) return null;
              // While somebody is carried, the one at the bottom is where the finger goes: next to the exit door.
              const { x, y } = dir === 'south' && dragging !== undefined ? { x: 132, y: 448 } : at[dir];
              return <Doorway key={dir} dir={dir} door={door} x={x * unit.x} y={y * unit.y} wide={dragging !== undefined} width={width} go={() => travel.go(dir)} />;
            })}
          </Animated.View>
        </Animated.View>
      </Taken.Provider>
      {travel.pending && doors[travel.pending] && <EdgePreview dir={travel.pending} name={doors[travel.pending]!.name} />}
    </View>
  );
}

/** A small arrow at the side of a place. While somebody is in the air it says where it leads. */
function Doorway({ dir, door, x, y, wide, width, go }: { dir: Direction; door: Door; x: number; y: number; wide: boolean; width: number; go: () => void }) {
  const level = dir === 'west' || dir === 'east';
  const label = wide ? <Text numberOfLines={1} style={[ui.sub, { color: ink, maxWidth: 104 }]}>{door.name}</Text> : <Text allowFontScaling={false} style={{ fontSize: 13 }}>{door.mark}</Text>;
  const sign = <Text allowFontScaling={false} style={{ fontFamily: 'Round', fontSize: 14, lineHeight: 16, color: ink }}>{arrow[dir]}</Text>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Go to ${door.name}`}
      onPress={go}
      hitSlop={level ? { top: 6, bottom: 6, left: 0, right: 12 } : { top: 6, bottom: 6, left: 10, right: 10 }}
      style={[ui.center, {
        position: 'absolute', zIndex: wide ? layer.called : layer.dim + 1, borderWidth: 1.5, borderColor: ink, backgroundColor: cream, gap: 1,
        ...(level ? { top: y - 23, minHeight: 46, paddingHorizontal: 4, minWidth: 25, ...(dir === 'west' ? { left: 0, borderLeftWidth: 0, borderTopRightRadius: 12, borderBottomRightRadius: 12 } : { right: 0, borderRightWidth: 0, borderTopLeftRadius: 12, borderBottomLeftRadius: 12 }) }
          : { top: y - 12, left: Math.max(4, Math.min(width - 60, x - 26)), minHeight: 24, minWidth: 52, paddingHorizontal: 7, flexDirection: 'row' as const, gap: 4, borderRadius: 12 }),
      }]}
    >
      {label}
      {sign}
    </Pressable>
  );
}
