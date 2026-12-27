import { isLogo, logoFor } from './logos';
import { labRooms, labSpots, type LabSpot } from './maps/lab';
import type { Friend } from './model';

type Known = Pick<Friend, 'id' | 'name' | 'badge' | 'note' | 'empty'>;
// Endings of a website that say nothing about whose it is.
const endings = /^(com|net|org|co|ph|gov|edu|io|app|me|info|biz|dev|tv|us|uk|jp|sg|au|ca|de|fr|in)$/;
const free = '~free', notes = '~notes';

/** The app or website a login is for, so its other logins can stand next to it. The logo says it best, then the name. */
export function appOf({ name, badge, note, empty }: Known): string {
  if (empty) return free;
  if (note) return notes;
  const mark = isLogo(badge) ? badge : logoFor(name);
  if (mark) return mark.toLowerCase();
  const plain = name.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '');
  if (/^[^\s@]+\.[a-z]{2,}$/.test(plain)) {
    const parts = plain.split('.').filter(Boolean);
    while (parts.length > 1 && endings.test(parts.at(-1)!)) parts.pop();
    return parts.at(-1)!;
  }
  // "Netflix (2)", "Netflix 2" and "Netflix - work" are all Netflix.
  return plain.replace(/\s*(\(.*\)|\s[-–—:|].*|\s\d+)$/, '').trim() || plain;
}

/** Where somebody waits in the lab. `group` counts the groups, for the colour of the pads they stand on. */
export type Stand = { page: number; spot: LabSpot; group?: number };
export type LabPlan = ReadonlyMap<number, Stand>;

type Group = { people: Known[]; group?: number };
/** Fills one lab: groups first, the biggest ones first, and then everyone who is on their own. */
function fill(groups: Group[], page: number, plan: Map<number, Stand>) {
  const total = groups.reduce((sum, { people }) => sum + people.length, 0);
  // A few newcomers wait right in front of the portals. The more there are, the more rooms they spread to.
  let open = 0;
  const rooms = labRooms.filter(({ spots }) => {
    if (open >= total * 1.3) return false;
    open += spots.length;
    return true;
  }).map(({ spots }) => ({ spots, left: spots.length, groups: [] as Group[] }));
  const roomiest = () => rooms.reduce((a, b) => (b.left > a.left ? b : a));
  const over: Group[] = [];
  for (const one of groups) {
    const room = roomiest();
    // Whoever is too many for one room is split up last, over what is left everywhere.
    if (one.people.length > room.left) over.push(one);
    else { room.groups.push(one); room.left -= one.people.length; }
  }
  for (const { people, group } of over) for (let rest = people; rest.length;) {
    const room = roomiest(), part = rest.slice(0, room.left);
    room.groups.push({ people: part, group });
    room.left -= part.length;
    rest = rest.slice(part.length);
  }
  for (const { spots, left, groups: here } of rooms) {
    // The spots nobody needs keep the groups apart.
    let next = 0;
    here.forEach(({ people, group }, i) => {
      next += Math.round((left * (i + 1)) / (here.length + 1)) - Math.round((left * i) / (here.length + 1));
      for (const { id } of people) plan.set(id, { page, spot: spots[next++]!, ...(group === undefined ? {} : { group }) });
    });
  }
}

/** Gives everyone in the lab a spot. Logins of one app or website wait together in the same room. */
export function planLab(friends: readonly Known[]): LabPlan {
  const apps = new Map<string, Known[]>();
  for (const friend of friends) {
    const app = appOf(friend), same = apps.get(app);
    if (same) same.push(friend);
    else apps.set(app, [friend]);
  }
  const order = [...apps].sort(([a, x], [b, y]) => Number(a === free) - Number(b === free) || y.length - x.length || a.localeCompare(b));
  const pages: Group[][] = [[]];
  let left = labSpots, coloured = 0;
  for (const [app, all] of order) {
    const group = all.length > 1 && app !== free ? coloured++ : undefined;
    for (let rest = all; rest.length;) {
      if (!left) { pages.push([]); left = labSpots; }
      const people = rest.slice(0, left);
      pages.at(-1)!.push({ people, group });
      left -= people.length;
      rest = rest.slice(people.length);
    }
  }
  const plan = new Map<number, Stand>();
  pages.forEach((groups, page) => fill(groups, page, plan));
  return plan;
}

/** Whoever is still here keeps their spot while the others leave. Only newcomers make everybody look for a new one. */
export const keepPlan = (friends: readonly Known[], plan?: LabPlan): LabPlan =>
  plan && friends.every(({ id }) => plan.has(id)) ? plan : planLab(friends);
