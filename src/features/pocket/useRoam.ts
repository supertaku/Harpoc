import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import type { Vector2, Direction } from '../../contracts/world';
import { choose, habit, seesawFrame, seesawFrameMs, seesawLift } from './activities';
import { heading } from './model';
import { isIndoor } from './indoor';
import { nearestCell, nearHome, planWalk, routeTo, type WalkingMap } from './routes';
import { facing, parkPixel, roomPixel, type Step } from './steps';
import { Taken } from './Taken';

export type Crowd = Map<number, { point: Vector2; target?: Vector2; busy?: boolean }>;
// `key` is empty for a habit, which needs no seat.
type Doing = { key?: string; steps: Step[]; index: number };

// Where a walker is at this moment, worked out from the clock. Asking Android for it on every frame
// kept the whole app busy.
class Agent {
  target?: Vector2;
  busy = false;
  private leg?: { to: Vector2; since: number; ms: number; easing: (part: number) => number };
  constructor(private at: Vector2) {}
  get point(): Vector2 {
    if (!this.leg) return this.at;
    const { to, since, ms, easing } = this.leg;
    const part = easing(Math.min(1, (Date.now() - since) / ms));
    return { x: this.at.x + (to.x - this.at.x) * part, y: this.at.y + (to.y - this.at.y) * part };
  }
  set point(p: Vector2) {
    this.at = p;
    this.leg = undefined;
  }
  glide(to: Vector2, ms: number, easing: (part: number) => number) {
    this.at = this.point;
    this.leg = { to, since: Date.now(), ms, easing };
  }
}

export function useRoam(
  id: number,
  anchor: Vector2,
  theme: number,
  map: WalkingMap,
  crowd: Crowd,
  width: number,
  height: number,
  paused: boolean,
  // Ends an activity at once, for example when someone is called over.
  dropped: boolean,
  greet: (a: number, b: number) => void,
  quiet = false,
) {
  const seats = useContext(Taken);
  const [offset] = useState(() => new Animated.ValueXY());
  const [direction, face] = useState<Direction>();
  const [puff, land] = useState(0);
  const [step, act] = useState<{ step: Step; turn: number }>();
  const doing = useRef<Doing | undefined>(undefined);
  const turns = useRef(0);
  const [agent] = useState(() => new Agent(anchor));
  const [stop] = useState(() => () => {
    doing.current = undefined;
    agent.busy = false;
    for (const [key, seat] of seats) if (seat.id === id) seats.delete(key);
    act(undefined);
  });
  useEffect(() => {
    crowd.set(id, agent);
    return () => {
      crowd.delete(id);
      for (const [key, seat] of seats) if (seat.id === id) seats.delete(key);
    };
  }, [agent, id, crowd, seats]);
  useEffect(() => {
    stop();
    agent.point = anchor;
    offset.setValue({ x: 0, y: 0 });
  }, [anchor.x, anchor.y, agent, offset, stop]);
  useEffect(() => {
    if (!dropped || !doing.current) return;
    stop();
    // Nobody is left halfway down the slide.
    const p = nearestCell(map, agent.point);
    agent.point = p;
    offset.setValue({ x: (p.x - anchor.x) * width, y: (p.y - anchor.y) * height });
  }, [dropped, stop, map, agent, offset, anchor.x, anchor.y, width, height]);
  useEffect(() => {
    if (paused || dropped) return;
    let canceled = false;
    let timeout: ReturnType<typeof setTimeout>;
    let ride: ReturnType<typeof setInterval> | undefined;
    // A walk or two between activities.
    let walks = Math.random() < 0.6 ? 1 : 0;
    const speed = quiet ? 23 : 38 + (id % 5) * 5;
    const pixel = isIndoor(theme) ? roomPixel : parkPixel;
    const neighborhood = nearHome(map, anchor);
    const there = (p: Vector2) => ({ x: (p.x - anchor.x) * width, y: (p.y - anchor.y) * height });
    const later = (run: () => void, ms: number) => { timeout = setTimeout(() => { if (!canceled) run(); }, ms); };
    function glide(p: Vector2, duration: number, done?: () => void, easing = Easing.linear) {
      agent.glide(p, duration, easing);
      Animated.timing(offset, { toValue: there(p), duration, easing, useNativeDriver: true, isInteraction: false })
        .start(({ finished }) => {
          if (!finished || canceled) return;
          agent.point = p;
          done?.();
        });
    }
    function follow(route: Vector2[], pace: number, done: () => void) {
      agent.target = route.at(-1);
      const next = () => {
        if (canceled) return;
        const p = route.shift();
        if (!p) {
          agent.target = undefined;
          face(undefined);
          done();
          return;
        }
        const dx = (p.x - agent.point.x) * width,
          dy = (p.y - agent.point.y) * height;
        face(heading(dx, dy));
        glide(p, Math.max(90, (Math.hypot(dx, dy) * 1000) / pace), next);
      };
      next();
    }
    function perform() {
      const now = doing.current;
      clearInterval(ride);
      const beat = now?.steps[now.index];
      if (!now || !beat) {
        stop();
        land((n) => n + 1);
        walks = 1 + Math.floor(Math.random() * 2);
        // Step off onto open ground before doing anything else.
        const ground = nearestCell(map, agent.point);
        if (now?.key) glide(ground, 280, () => later(stroll, 500 + Math.random() * 900));
        else later(stroll, 600 + Math.random() * 1200);
        return;
      }
      agent.busy = true;
      const from = { x: agent.point.x * 100, y: agent.point.y * 100 };
      act({ step: { ...beat, face: facing(beat, from, width, height) }, turn: ++turns.current });
      if (beat.puff) land((n) => n + 1);
      if (beat.to && !beat.ride) glide({ x: beat.to.x / 100, y: beat.to.y / 100 }, beat.ms, undefined, beat.rush ? Easing.in(Easing.quad) : Easing.linear);
      if (beat.ride) {
        const base = beat.to ? beat.to.y / 100 : agent.point.y;
        const x = ((beat.to ? beat.to.x / 100 : agent.point.x) - anchor.x) * width;
        const side = beat.ride === 'left' ? 1 : -1;
        ride = setInterval(() => {
          const lift = side * seesawLift[seesawFrame(seats)]! * pixel.y / 100;
          agent.point = { x: anchor.x + x / width, y: base - lift };
          offset.setValue({ x, y: (base - lift - anchor.y) * height });
        }, seesawFrameMs);
        now.steps = now.steps.map((s) => (s.ride ? { ...s, to: { x: (anchor.x + x / width) * 100, y: base * 100 } } : s));
      }
      later(() => {
        now.index++;
        perform();
      }, beat.ms);
    }
    function visit(found: NonNullable<ReturnType<typeof choose>>) {
      const seat = { x: found.seat.x / 100, y: found.seat.y / 100 };
      const route = routeTo(map, agent.point, nearestCell(map, seat));
      if (!route) return false;
      seats.set(found.key, { id, aboard: false });
      follow(route, speed * 1.25, () => {
        agent.busy = true;
        face(heading((seat.x - agent.point.x) * width, (seat.y - agent.point.y) * height));
        glide(seat, 300, () => {
          face(undefined);
          seats.set(found.key, { id, aboard: true });
          doing.current = { key: found.key, steps: found.seat.steps(Math.random), index: 0 };
          perform();
        });
      });
      return true;
    }
    function arrive() {
      land((n) => n + 1);
      for (const [peer, other] of crowd) {
        if (peer !== id && !other.busy &&
          Math.hypot((agent.point.x - other.point.x) * width, (agent.point.y - other.point.y) * height) < 114) {
          greet(id, peer);
          break;
        }
      }
      const pastime = habit(quiet);
      if (!pastime) {
        later(stroll, (quiet ? 6400 : 1400) + Math.random() * 2600);
        return;
      }
      // The pause gives a greeting the chance to start first.
      later(() => {
        doing.current = { steps: [pastime], index: 0 };
        perform();
      }, 450);
    }
    function stroll() {
      if (walks-- <= 0) {
        const found = choose(theme, seats, agent.point, quiet, crowd.size);
        if (found && visit(found)) return;
      }
      const others = Array.from(crowd.values()).filter((other) => other !== agent);
      // Too far from home after an activity: walk back.
      const away = Math.abs(agent.point.x - anchor.x) > 0.2 || Math.abs(agent.point.y - anchor.y) > 0.15;
      const cells = neighborhood.cells;
      const route = away
        ? routeTo(map, agent.point, cells[Math.floor(Math.random() * cells.length)]!) ?? []
        : planWalk(neighborhood, agent.point, others.flatMap((o) => (o.target ? [o.point, o.target] : [o.point])));
      if (!route.length) {
        later(stroll, 750);
        return;
      }
      follow(route, speed, arrive);
    }
    // Carry on after a panel closes. Otherwise start soon, so the place is lively from the first look.
    if (doing.current) perform();
    else later(stroll, 350 + (id % 6) * 420 + Math.random() * 700);
    return () => {
      canceled = true;
      clearTimeout(timeout);
      clearInterval(ride);
      const p = agent.point;
      agent.point = p;
      offset.setValue(there(p));
      agent.target = undefined;
      face(undefined);
      // Still on the way to a seat: let somebody else have it.
      if (!doing.current) {
        agent.busy = false;
        for (const [key, seat] of seats) if (seat.id === id) seats.delete(key);
      }
    };
  }, [id, anchor.x, anchor.y, theme, map, crowd, seats, agent, offset, width, height, paused, dropped, greet, quiet, stop]);
  return { offset, agent, direction, puff, step: step?.step, turn: step?.turn };
}
