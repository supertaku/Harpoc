import { twins, type Known } from './same';

/** Logins someone said are different, as groups in which everyone differs from everyone else. */
export type Apart = number[][];

/** Were these two told apart? */
export function toldApart(groups: Apart) {
  const home = new Map<number, Set<number>>();
  groups.forEach((ids, group) => ids.forEach((id) => home.set(id, (home.get(id) ?? new Set()).add(group))));
  return (a: number, b: number) => {
    const mine = home.get(a), other = home.get(b);
    return !!mine && !!other && [...mine].some((group) => other.has(group));
  };
}

/** Adds what was just learned. Groups that a bigger one already covers go. */
export function learnApart(groups: Apart, more: Apart): Apart {
  const kept: Apart = [];
  const home = new Map<number, number[][]>();
  for (const ids of [...groups, ...more].map((group) => [...new Set(group)]).filter((group) => group.length > 1).sort((a, b) => b.length - a.length))
    if (!home.get(ids[0]!)?.some((group) => ids.every((id) => group.includes(id)))) {
      kept.push(ids);
      for (const id of ids) home.set(id, [...home.get(id) ?? [], ids]);
    }
  return kept;
}

/** The new ones differ from each other, and from everyone here who looks like one of them. */
export const newApart = (ids: number[], alike: number[]): Apart => (alike.length ? alike.map((id) => [id, ...ids]) : [ids]);

/** When logins become one, it stays apart from everyone the others were told apart from. */
export function mergeApart(groups: Apart, keep: number, others: number[]): Apart {
  return learnApart(groups, groups.filter((ids) => !ids.includes(keep) && ids.some((id) => others.includes(id)))
    .map((ids) => [keep, ...ids.filter((id) => !others.includes(id))]));
}

/** Twins, without those someone said are different. */
export const twinsOf = <T extends Known & { id: number }>(list: readonly T[], groups: Apart) => {
  const apart = toldApart(groups);
  return twins(list, (a, b) => !apart(a.id, b.id));
};
