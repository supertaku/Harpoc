import { guessBadge } from '../pocket/guess';
import { arrivals as station, newcomer, type Space } from '../pocket/model';
import type { Arrival } from '../demo/session';
import type { Found } from './logins';

// `cut`: not all details fit. `details`: the password stays, only a website or details are new.
export type Choice = { found: Found; replaces?: number; earlier?: string[]; cut?: boolean; details?: boolean; different?: number };

/** Sends everyone to New arrivals, in the same outfit. `build` holds that place when the town doesn't have it yet, `space` is where it is. */
export function arrange(list: Choice[], rooms: Space[]) {
  const words = ({ name, sites, packages }: Found) => [name, ...sites, ...packages].join(' ');
  const moving = list.some(({ replaces }) => replaces === undefined);
  const known = rooms.findIndex(({ name }) => name.toLowerCase() === station.name.toLowerCase());
  const space = known < 0 ? rooms.length : known;
  const arrivals: Arrival[] = list.map((one) => ({
    ...one, look: { space: one.replaces === undefined ? space : 0, sprite: newcomer, badge: one.found.note ? '✉' : guessBadge(words(one.found)) },
  }));
  return { arrivals, build: moving && known < 0 ? [station] : [], space: moving ? space : undefined };
}
