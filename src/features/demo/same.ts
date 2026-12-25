// Kept for a login saved without a username. The saved format always needs one.
export const noUsername = 'No username';
export const hasUsername = (identity: string) => identity.trim().toLowerCase() !== noUsername.toLowerCase() && !!identity.trim();

export type Known = { name: string; identity: string; sites: readonly string[]; packages: readonly string[] };
/** Sure: one account. Maybe: ask first. Nothing: two different logins. */
export type Likeness = 'sure' | 'maybe';

const plain = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();
const user = (identity: string) => (hasUsername(identity) ? plain(identity) : '');
const shared = (a: readonly string[], b: readonly string[]) => a.some((item) => b.includes(item));

/** The one rule for "is this the same login?". SameLogin.kt follows it too, and both run tests/same-login/samples.json. */
export function likeness(a: Known, b: Known): Likeness | undefined {
  const name = user(a.identity);
  if (name !== user(b.identity)) return;
  if (shared(a.sites, b.sites) || shared(a.packages, b.packages)) return name ? 'sure' : 'maybe';
  // Two websites that both call themselves Portal are two logins, even with one username.
  if (a.sites.length && b.sites.length) return;
  return plain(a.name) === plain(b.name) ? 'maybe' : undefined;
}

/** Finds likely matches among thousands without comparing everyone with everyone. The surest come first. */
export class Lookup<T extends Known> {
  private readonly shelves = new Map<string, T[]>();
  constructor(list: readonly T[] = []) { list.forEach((item) => this.add(item)); }
  private keys({ name, identity, sites, packages }: Known) {
    const who = user(identity);
    return [`n:${plain(name)}`, ...sites.map((site) => `s:${site}`), ...packages.map((item) => `p:${item}`)].map((key) => `${who}\n${key}`);
  }
  add(item: T) {
    for (const key of this.keys(item)) {
      const shelf = this.shelves.get(key);
      if (shelf) shelf.push(item);
      else this.shelves.set(key, [item]);
    }
  }
  find(known: Known) {
    const found = new Set(this.keys(known).flatMap((key) => this.shelves.get(key) ?? []));
    return [...found].flatMap((item) => {
      const like = likeness(known, item);
      return like ? [{ item, like }] : [];
    }).sort((a, b) => Number(b.like === 'sure') - Number(a.like === 'sure'));
  }
}

/** Groups logins that look like one account. Everyone in a group has to fit with everyone else in it. */
export function twins<T extends Known>(list: readonly T[], may: (a: T, b: T) => boolean = () => true) {
  const groups: T[][] = [];
  const home = new Map<T, T[]>();
  const seen = new Lookup<T>();
  for (const item of list) {
    const group = seen.find(item).map((match) => home.get(match.item)!).find((members) => members.every((other) => likeness(item, other) && may(item, other)));
    if (group) group.push(item);
    else groups.push([item]);
    home.set(item, group ?? groups.at(-1)!);
    seen.add(item);
  }
  return groups.filter((members) => members.length > 1);
}
