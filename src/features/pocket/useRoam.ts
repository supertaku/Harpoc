import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import type { Vector2, Direction } from '../../contracts/world';
import { heading } from './model';
import { nearHome, planWalk, type WalkingMap } from './routes';

export type Crowd = Map<number, { point: Vector2; target?: Vector2 }>;
export function useRoam(
  id: number,
  anchor: Vector2,
  map: WalkingMap,
  crowd: Crowd,
  width: number,
  height: number,
  paused: boolean,
  greet: (a: number, b: number) => void,
  quiet = false,
) {
  const [offset] = useState(() => new Animated.ValueXY());
  const [direction, face] = useState<Direction>();
  const [puff, land] = useState(0);
  const [resting, rest] = useState<Direction>();
  const [agent] = useState(() => ({ point: anchor, target: undefined as Vector2 | undefined }));
  useEffect(() => {
    crowd.set(id, agent);
    return () => {
      crowd.delete(id);
    };
  }, [agent, id, crowd]);
  useEffect(() => {
    agent.point = anchor;
    offset.setValue({ x: 0, y: 0 });
  }, [anchor.x, anchor.y, agent, offset]);
  useEffect(() => {
    if (paused) return;
    let canceled = false;
    let timeout: ReturnType<typeof setTimeout>;
    const speed = quiet ? 23 : 38 + (id % 5) * 5;
    const listener = offset.addListener(({ x, y }) => {
      agent.point = { x: anchor.x + x / width, y: anchor.y + y / height };
    });
    const neighborhood = nearHome(map, anchor);
    function stroll() {
      rest(undefined);
      const others = Array.from(crowd.values()).filter((other) => other !== agent);
      const route = planWalk(
        neighborhood,
        agent.point,
        others.flatMap((o) => (o.target ? [o.point, o.target] : [o.point])),
      );
      agent.target = route.at(-1);
      if (!agent.target) {
        timeout = setTimeout(stroll, 750);
        return;
      }
      function next() {
        if (canceled) return;
        const p = route.shift();
        if (!p) {
          agent.target = undefined;
          face(undefined);
          land((n) => n + 1);
          for (const [peer, other] of crowd) {
            if (
              peer !== id &&
              Math.hypot((agent.point.x - other.point.x) * width, (agent.point.y - other.point.y) * height) <
                114
            ) {
              greet(id, peer);
              break;
            }
          }
          // Now and then they sit down for a while. Quiet Hours makes everyone sleepier.
          const sits = Math.random() < (quiet ? 0.7 : 0.34);
          if (sits) rest(Math.random() < 0.5 ? 'east' : 'west');
          timeout = setTimeout(stroll, (quiet ? 6400 : 1800) + (sits ? 4500 : 0) + Math.random() * 3800);
          return;
        }
        const dx = (p.x - agent.point.x) * width,
          dy = (p.y - agent.point.y) * height;
        face(heading(dx, dy));
        Animated.timing(offset, {
          toValue: { x: (p.x - anchor.x) * width, y: (p.y - anchor.y) * height },
          duration: Math.max(90, (Math.hypot(dx, dy) * 1000) / speed),
          easing: Easing.linear,
          useNativeDriver: true,
          isInteraction: false,
        }).start(({ finished }) => {
          if (finished && !canceled) {
            agent.point = p;
            next();
          }
        });
      }
      next();
    }
    timeout = setTimeout(stroll, 650 + (id % 6) * 550 + Math.random() * 950);
    return () => {
      canceled = true;
      clearTimeout(timeout);
      offset.removeListener(listener);
      offset.stopAnimation();
      agent.target = undefined;
      face(undefined);
      rest(undefined);
    };
  }, [id, anchor.x, anchor.y, map, crowd, agent, offset, width, height, paused, greet, quiet]);
  return { offset, agent, direction, puff, resting };
}
