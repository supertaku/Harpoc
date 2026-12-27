import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import type { Vector2 } from '../../contracts/world';
import { nap, pages, s, scroll } from './maps/acts';
import { board, type Act, type Place, type Seat, type Trip } from './maps/board';
import { walk } from './maps/direct';
import { pixels, walkBetween, wayHome, wayTo } from './maps/ways';
import { Agent, Player, type Crowd, type Playing } from './player';
import { pick, type Step } from './steps';
import { seesawFrame, seesawFrameMs, seesawLift } from './Taken';

// In Quiet Hours everybody keeps still: a nap, a book, the phone.
const calm: readonly Act[] = [nap, pages, scroll, () => [s(6000, { feeling: '🍃' })]];
/** What someone does next, never the same thing twice in a row. */
export function nextAct(seat: Seat, last: Act | undefined, quiet: boolean, random = Math.random): Act {
  const list = quiet ? (seat.pose.look === 'sleep' ? [nap] : calm) : seat.acts;
  const fresh = list.filter((act) => act !== last);
  return pick(random, fresh.length ? fresh : list);
}

/** There, whatever they do there, and the same way back, with the cup still in hand. */
export function outing(place: Place, seat: Seat, trip: Trip, pace: number, random = Math.random): Step[] {
  const way = wayTo(place.ways, seat, trip), there = trip.steps(random), carry = there.at(-1)?.carry;
  return [...walk(way, pace), ...there, ...walk([...way].reverse(), pace, carry ? { carry } : {})];
}

/** Their part in a scene that everybody starts at the same moment. */
export type Cue = { steps: Step[]; turn: number };
/** Where a friend waits for them. In percent of the place. */
export type Meet = Vector2 & { turn: number };
type Options = {
  id: number;
  seat: Seat;
  place: Place;
  crowd: Crowd;
  width: number;
  height: number;
  // Everything stops and carries on from the same moment later.
  paused: boolean;
  // Sitting still: less movement, or resting after wrong answers.
  frozen: boolean;
  quiet: boolean;
  // Counts up each time someone asks for them. They jump up and wave.
  called?: number;
  cue?: Cue;
  meet?: Meet;
  met: (id: number, turn: number) => void;
};
const percent = ({ x, y }: Vector2) => ({ x: x * 100, y: y * 100 });

/**
 * Someone's life at their own spot. They play little scenes there, get up for a reason, meet a neighbour, take their
 * part when the whole place does something together, and always come back to the same spot.
 */
export function useSpot({ id, seat, place, crowd, width, height, paused, frozen, quiet, called = 0, cue, meet, met }: Options) {
  const anchor = { x: seat.x / 100, y: seat.y / 100 };
  const [playing, show] = useState<Playing>({ turn: 0, depth: seat.y });
  const [away, leave] = useState(false);
  const [puff, land] = useState(0);
  const [offset] = useState(() => new Animated.ValueXY());
  const [lift] = useState(() => new Animated.Value(0));
  const [agent] = useState(() => new Agent(anchor));
  const [player] = useState(() => new Player(agent, offset, (next) => {
    show(next);
    const p = next.step?.to ?? percent(agent.point);
    leave(Math.hypot((p.x - home.current.x) / 100 * board.width, (p.y - home.current.y) / 100 * board.height) > 1.5);
  }));
  const home = useRef<Vector2>(seat);
  home.current = seat;
  const last = useRef<Act | undefined>(undefined);
  const nextTrip = useRef(0);
  const greeted = useRef(0);
  const played = useRef(0);
  const [again, restart] = useState(0);
  // A scene that is over doesn't interrupt anybody.
  const part = useRef(cue);
  if (cue) part.current = cue;

  useEffect(() => {
    crowd.set(id, agent);
    return () => { if (crowd.get(id) === agent) crowd.delete(id); };
  }, [agent, id, crowd]);
  useEffect(() => player.fit(anchor, width, height), [player, anchor.x, anchor.y, width, height]);
  useEffect(() => { if (paused) player.hold(); else player.release(); }, [player, paused]);

  useEffect(() => {
    let over = false;
    let trip: Trip | undefined;
    const { pace, stay, up } = place.rhythm;
    const speed = quiet ? pace * 0.6 : pace * (0.9 + (id % 5) * 0.05);
    const random = Math.random;
    const play = (steps: Step[], done: () => void) => player.play(steps, () => { if (!over) done(); });
    const back = () => {
      if (trip) crowd.outs.delete(trip);
      trip = undefined;
      agent.busy = false;
      nextTrip.current = Date.now() + (stay[0] + random() * (stay[1] - stay[0])) * 1000;
    };
    function goHome(done: () => void) {
      const way = wayHome(place.ways, seat, percent(agent.point));
      if (!way) {
        agent.busy = false;
        return done();
      }
      agent.busy = true;
      play(walk(way, speed * 1.25), () => {
        agent.busy = false;
        leave(false);
        land((n) => n + 1);
        done();
      });
    }
    const rest = () => play([s(quiet ? 5000 + random() * 9000 : 900 + random() * 2000)], live);
    function live() {
      if (!quiet && !agent.expecting && !crowd.hold.has(id) && crowd.outs.size < up && Date.now() > nextTrip.current) {
        const free = seat.trips.filter((reason) => !crowd.outs.has(reason));
        if (free.length) {
          const out = pick(random, free);
          trip = out;
          crowd.outs.add(out);
          agent.busy = true;
          return play(outing(place, seat, out, speed, random), () => {
            back();
            if (out.then) play(out.then(random), rest);
            else rest();
          });
        }
      }
      last.current = nextAct(seat, last.current, quiet, random);
      play(last.current(random), () => goHome(rest));
    }
    if (!nextTrip.current) nextTrip.current = Date.now() + 1500 + random() * stay[0] * 350;
    const show = part.current;
    if (frozen) {
      player.put(anchor);
      play([], () => leave(false));
      agent.busy = false;
    } else if (meet) {
      agent.busy = true;
      const from = percent(agent.point);
      const way = wayHome(place.ways, seat, from) ? walkBetween(place.ways, pixels(from), pixels(meet)) : wayTo(place.ways, seat, meet);
      play(walk(way, speed * 1.2), () => {
        land((n) => n + 1);
        met(id, meet.turn);
      });
    } else if (show && show.turn !== played.current) {
      played.current = show.turn;
      agent.busy = true;
      play(show.steps, () => goHome(rest));
    } else if (called && greeted.current !== called) {
      greeted.current = called;
      player.put(anchor);
      play([s(520, { look: 'stand', face: 'south', move: 'startle', feeling: 'oh' }), s(2300, { look: 'stand', face: 'south', move: 'hops', feeling: '👋', spark: true })], rest);
    } else goHome(() => play([s(300 + ((id * 7) % 10) * 260 + random() * 500)], live));
    return () => {
      over = true;
      if (trip) crowd.outs.delete(trip);
      player.halt();
    };
  }, [id, seat, place, crowd, agent, player, frozen, quiet, called, again, meet?.turn, part.current?.turn, met]);

  // Up and down with the seesaw, in step with its pictures.
  const { ride } = seat.pose;
  const riding = !!ride && !away && !paused && !frozen;
  useEffect(() => {
    if (!riding) {
      if (!paused) lift.setValue(0);
      return;
    }
    const timer = setInterval(() => lift.setValue(-(ride === 'left' ? 1 : -1) * seesawLift[seesawFrame()]!), seesawFrameMs);
    return () => clearInterval(timer);
  }, [riding, ride, paused, lift]);

  /** Puts them down somewhere, in fractions of the place. They hurry back to their spot from there. */
  const drop = useCallback((p: Vector2) => {
    player.put(p);
    leave(true);
    restart((n) => n + 1);
  }, [player]);
  return { offset, lift, agent, puff, away, drop, ...playing };
}
