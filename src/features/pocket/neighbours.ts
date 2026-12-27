import { useCallback, useEffect, useRef, useState } from 'react';
import type { Vector2 } from '../../contracts/world';
import type { Meeting } from './conversations';
import { duetLength, duets, nextDuet, type Beat } from './duets';
import { board, spot, type Place } from './maps/board';
import { along, long, pixels, walkBetween } from './maps/ways';
import type { Friend } from './model';
import type { Agent, Crowd } from './player';
import { spotsPerPage } from './seating';
import { pick } from './steps';
import type { Point } from './strips';

/** Where somebody sits on their page, from 0 to 11. */
export const spotOf = (friend: Pick<Friend, 'seat'>) => (friend.seat ?? 0) % spotsPerPage;

// Two spots close to each other. `at` is where the two can stand together, the first one's side first.
export type Pair = { a: number; b: number; at?: [Vector2, Vector2]; talk: boolean };
const known = new WeakMap<Place, Pair[]>();
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Everyone who is near enough to say something, or to get up for each other. */
export function pairsOf(place: Place): Pair[] {
  const ready = known.get(place);
  if (ready) return ready;
  const feet = place.seats.map(pixels);
  const door = place.seats.map((seat) => pixels(seat.out.at(-1) ?? seat));
  const pairs = place.seats.flatMap((first, a) => place.seats.flatMap((second, b): Pair[] => {
    if (b <= a) return [];
    const talk = far(feet[a]!, feet[b]!) <= 64;
    // Whoever never leaves their spot, like somebody in a rowing boat, only waves across.
    if (!first.trips.length || !second.trips.length) return talk ? [{ a, b, talk }] : [];
    const way = walkBetween(place.ways, door[a]!, door[b]!), length = long(way);
    const here = along(way, length / 2 - 12), there = along(way, length / 2 + 12);
    // Side by side, in the open, and never on somebody else's toes.
    const free = [here, there].every((p) => p[0] > 12 && p[0] < board.width - 12 && p[1] > 92 && p[1] < 372 &&
      feet.every((q, i) => i === a || i === b || far(p, q) > 17)) && Math.abs(here[0] - there[0]) > 13;
    return length <= 130 && free ? [{ a, b, talk, at: [spot(...here), spot(...there)] }] : talk ? [{ a, b, talk }] : [];
  }));
  known.set(place, pairs);
  return pairs;
}

export type Duo = { a: number; b: number; index: number; turn: number; spots: Record<number, Vector2>; on: boolean };

/** Now and then two neighbours get up, meet halfway, share a moment, and go back. Or they just talk across. */
export function useNeighbours(place: Place, friends: Friend[], crowd: Crowd, live: boolean, quiet: boolean) {
  const [duo, pair] = useState<Duo>();
  const [talk, setTalk] = useState<Meeting>();
  const [again, retry] = useState(0);
  const turn = useRef(Math.floor(Math.random() * 10));
  const last = useRef(-1);
  const here = useRef<number[]>([]);
  const people = useRef(friends);
  people.current = friends;
  useEffect(() => {
    if (live) return;
    pair(undefined);
    setTalk(undefined);
  }, [live, quiet]);
  useEffect(() => {
    if (!live || duo || talk) return;
    const timer = setTimeout(() => {
      const at = new Map(people.current.map((friend) => [spotOf(friend), friend.id]));
      const ready = (index: number) => {
        const id = at.get(index), agent = id === undefined ? undefined : crowd.get(id);
        return !!agent && !agent.busy && !agent.expecting && !crowd.hold.has(id!);
      };
      const free = pairsOf(place).filter(({ a, b }) => ready(a) && ready(b));
      const next = ++turn.current;
      const up = quiet || (next % 3 > 0 && crowd.outs.size + 2 <= Math.max(2, place.rhythm.up));
      // Nobody gets up in the middle of a song. They say it across the room.
      const met = up ? free.filter(({ at }) => at) : [], meet = quiet || met.length > 0;
      const fits = meet ? met : free.filter(({ talk }) => talk);
      if (!fits.length) return retry((n) => n + 1);
      const { a: first, b: second, at: spots } = pick(Math.random, fits);
      const [left, right] = [at.get(first)!, at.get(second)!];
      if (!meet) return setTalk({ a: left, b: right, index: next, reply: false });
      const index = nextDuet(last.current, quiet);
      last.current = index;
      here.current = [];
      const [a, b] = Math.random() < 0.5 ? [left, right] : [right, left];
      pair({ a, b, index, turn: next, spots: { [left]: spots![0], [right]: spots![1] }, on: false });
    }, quiet ? 28_000 + Math.random() * 16_000 : 5000 + Math.random() * 9000);
    return () => clearTimeout(timer);
  }, [live, duo, talk, again, quiet, place, crowd]);
  useEffect(() => {
    if (!duo) return;
    // Someone who never makes it doesn't keep the other one waiting.
    const timer = setTimeout(() => pair(undefined), duo.on ? duetLength(duets[duo.index]!) : 14_000);
    return () => clearTimeout(timer);
  }, [duo]);
  useEffect(() => {
    if (!talk) return;
    const timer = setTimeout(() => setTalk(talk.reply ? undefined : { ...talk, reply: true }), 1750);
    return () => clearTimeout(timer);
  }, [talk]);
  const met = useCallback((id: number, at: number) => {
    if (at !== turn.current) return;
    if (!here.current.includes(id)) here.current.push(id);
    if (here.current.length > 1) pair((old) => old && { ...old, on: true });
  }, []);
  return { duo, talk, met };
}

export type Gift = { id: number; item: string; turn: number; pip: boolean };
export const thanks = (item: string): Beat[] => [
  { ms: 620, move: 'startle', feeling: 'oh' }, { ms: 1300, move: 'hops', feeling: item, spark: true }, { ms: 1100, move: 'giggle', feeling: 'love' },
];

/** Every so often a visitor, or Pip himself, brings somebody something. */
export function useGifts(place: Place, friends: Friend[], crowd: Crowd, live: boolean) {
  const [gift, send] = useState<Gift>();
  const [given, give] = useState<{ id: number; turn: number; beats: Beat[] }>();
  const [again, retry] = useState(0);
  const turn = useRef(0);
  const people = useRef(friends);
  people.current = friends;
  const waiting = useRef<Agent | undefined>(undefined);
  const done = useCallback(() => {
    if (waiting.current) waiting.current.expecting = false;
    waiting.current = undefined;
    send(undefined);
    give(undefined);
  }, []);
  useEffect(() => { if (!live) done(); }, [live, done]);
  useEffect(() => {
    if (!live || gift) return;
    const timer = setTimeout(() => {
      // Only to spots a visitor can walk up to.
      const free = people.current.filter((friend) => crowd.get(friend.id)?.busy === false && !crowd.hold.has(friend.id) &&
        place.seats[spotOf(friend)]!.trips.length > 0);
      if (!free.length || crowd.hold.size) return retry((n) => n + 1);
      const { id } = pick(Math.random, free);
      waiting.current = crowd.get(id)!;
      waiting.current.expecting = true;
      const next = ++turn.current;
      send({ id, item: pick(Math.random, place.callers), turn: next, pip: next % 3 === 0 });
    }, (turn.current ? 24_000 : 11_000) + Math.random() * 16_000);
    return () => clearTimeout(timer);
  }, [live, gift, again, place, crowd]);
  const hand = useCallback(() => { if (gift) give({ id: gift.id, turn: 1000 + gift.turn, beats: thanks(gift.item) }); }, [gift]);
  return { gift, given, hand, done };
}
