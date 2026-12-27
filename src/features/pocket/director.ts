import { useCallback, useEffect, useRef, useState } from 'react';
import { lasts } from './maps/direct';
import type { Place, Scene } from './maps/board';
import type { Friend } from './model';
import { spotOf } from './neighbours';
import type { Crowd } from './player';

/** A scene that is playing. `parts` says who plays what, by character. */
export type Show = Scene & { turn: number; length: number; parts: ReadonlyMap<number, Scene['cast'][number]> };
export const showTimes = { first: 7000, gap: 30_000, wait: 22_000 };

export const lengthOf = ({ cast, things = [], dim }: Scene) =>
  Math.max(...Object.values(cast).map(lasts), ...things.map(({ at }) => at.at(-1)![0]), dim?.[1] ?? 0);

/** Gives every part to whoever sits at that spot, or nothing when somebody is missing. */
export function castFor(scene: Scene, friends: Friend[]) {
  const at = new Map(friends.map((friend) => [spotOf(friend), friend.id]));
  const parts = new Map(Object.entries(scene.cast).map(([seat, steps]) => [at.get(Number(seat)) ?? NaN, steps]));
  return [...parts.keys()].some(Number.isNaN) ? undefined : parts;
}

/**
 * Now and then the whole place does something together. The director calls the cast, waits until everyone is back at
 * their own spot, and starts all of them at the same moment.
 */
export function useDirector(place: Place, friends: Friend[], crowd: Crowd, live: boolean) {
  const [show, play] = useState<Show>();
  const [again, retry] = useState(0);
  const turn = useRef(0);
  const next = useRef(Math.floor(Math.random() * Math.max(1, place.scenes.length)));
  const people = useRef(friends);
  people.current = friends;
  const over = useCallback(() => {
    crowd.hold.clear();
    play(undefined);
  }, [crowd]);
  useEffect(() => {
    if (!live || show || !place.scenes.length) return;
    let poll: ReturnType<typeof setInterval>, on = false;
    const timer = setTimeout(() => {
      const scene = place.scenes[next.current++ % place.scenes.length]!(Math.random), parts = castFor(scene, people.current);
      if (!parts || [...parts.keys()].some((id) => !crowd.has(id))) return retry((n) => n + 1);
      for (const id of parts.keys()) crowd.hold.add(id);
      const since = Date.now();
      poll = setInterval(() => {
        const ready = [...parts.keys()].every((id) => {
          const agent = crowd.get(id);
          return agent && !agent.busy && !agent.expecting;
        });
        if (ready) {
          clearInterval(poll);
          on = true;
          return play({ ...scene, parts, turn: ++turn.current, length: lengthOf(scene) });
        }
        if (Date.now() - since < showTimes.wait) return;
        crowd.hold.clear();
        clearInterval(poll);
        retry((n) => n + 1);
      }, 200);
    }, turn.current ? showTimes.gap + Math.random() * 25_000 : showTimes.first + Math.random() * 4000);
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      // Not once the scene is on: then they are held until it is over.
      if (!on) crowd.hold.clear();
    };
  }, [live, show, again, place, crowd]);
  return { show, over };
}
