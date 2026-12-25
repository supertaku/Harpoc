import { guessBadge, guessPlace, placeToBuild } from '../pocket/guess';
import { newLook, templates, type Space } from '../pocket/model';
import type { Arrival } from '../demo/session';
import type { Found } from './logins';

// About three pages of characters each, so nobody has to flip forever.
const comfortable = 18;
const mostNew = 6;
// Places that suit anyone, for when the town gets crowded.
const anyone = [3, 0, 8, 9, 7, 6, 10, 16];

// `cut`: not all details fit. `details`: the password stays, only a website or details are new.
export type Choice = { found: Found; replaces?: number; earlier?: string[]; cut?: boolean; details?: boolean; different?: number };

/** Finds everyone a look, an icon and a fitting place. New places come at the end of the town. */
export function arrange(list: Choice[], rooms: Space[], here: number[], build: boolean) {
  const words = ({ name, sites, packages }: Found) => [name, ...sites, ...packages].join(' ');
  const town = [...rooms];
  const add = (theme: number) => town.push({ name: templates[theme]!.name, theme });
  const fresh = (theme: number) => !town.some((room) => room.theme === theme || room.name.toLowerCase() === templates[theme]!.name.toLowerCase());
  const moving = list.filter(({ replaces }) => replaces === undefined);
  if (build) {
    // Two banks are enough in a small town. A big move needs more before a place is built for them.
    const worthIt = Math.max(2, Math.round(moving.length / 12));
    const wanted = new Map<number, number>();
    for (const { found } of moving) {
      const theme = found.note ? undefined : placeToBuild(words(found), rooms);
      if (theme !== undefined) wanted.set(theme, (wanted.get(theme) ?? 0) + 1);
    }
    for (const [theme, count] of [...wanted].sort((a, b) => b[1] - a[1]))
      if (count >= worthIt && town.length < rooms.length + mostNew && fresh(theme)) add(theme);
    const people = here.reduce((sum, n) => sum + n, 0) + moving.length;
    for (const theme of anyone)
      if (people > town.length * comfortable && town.length < rooms.length + mostNew && fresh(theme)) add(theme);
  }
  const crowd = town.map((_, i) => here[i] ?? 0);
  const quietest = () => crowd.indexOf(Math.min(...crowd));
  const places = new Map<Choice, number>();
  const settle = (one: Choice, space: number) => { places.set(one, space); crowd[space]!++; };
  // Those who belong somewhere go first. Everyone else fills the quieter places.
  const rest = moving.filter((one) => {
    const space = one.found.note ? undefined : guessPlace(words(one.found), town);
    if (space !== undefined) settle(one, space);
    return space === undefined;
  });
  rest.forEach((one) => settle(one, moving.length < 6 ? 0 : quietest()));
  const arrivals: Arrival[] = list.map((one) => ({
    ...one, look: { space: places.get(one) ?? 0, sprite: newLook(), badge: one.found.note ? '✉' : guessBadge(words(one.found)) },
  }));
  return { arrivals, build: town.slice(rooms.length) };
}
