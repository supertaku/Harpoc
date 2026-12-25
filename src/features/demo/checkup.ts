import { twinsOf, type Apart } from './apart';
import type { Known } from './same';

export type Checked = { id: number; name: string; identity: string; password: string; changedAt?: number } & Partial<Pick<Known, 'sites' | 'packages'>>;
export type Checkup = { twins: number[][]; reused: number[][]; weak: number[]; old: number[]; checked: number };

const common = new Set(('password passw0rd qwerty qwertyuiop asdfgh asdfghjkl zxcvbnm iloveyou mahalkita mahalko welcome letmein admin login ' +
  'monkey dragon sunshine princess football basketball superman batman pokemon abcdef abc abcd test guest user hello secret ' +
  'changeme default philippines manila jesus jesuschrist google facebook samsung iphone android').split(' '));
const runs = ['01234567890', '09876543210', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiopasdfghjklzxcvbnm'];
const twoYears = 2 * 365 * 24 * 60 * 60 * 1000;

/** Easy to guess: short, common, a pattern, or made from the login's own name. */
export function easyToGuess({ password, name, identity }: Pick<Checked, 'password' | 'name' | 'identity'>) {
  const text = password.toLowerCase();
  if (text.length < 8 || new Set(text).size < 4 || (/^\d+$/.test(text) && text.length < 12)) return true;
  if (runs.some((run) => run.includes(text))) return true;
  const word = text.replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/[@4]/g, 'a').replace(/[$5]/g, 's');
  if (common.has(word) || (word.length < 4 && text.length < 10)) return true;
  const own = [name, identity.split('@')[0]!].flatMap((part) => part.toLowerCase().split(/[^a-z0-9]+/)).filter((part) => part.length > 3);
  return text.length < 14 && own.some((part) => text.includes(part));
}

/** What to say about a password while it is typed. Nothing until there is something to judge. */
export function opinionOf(town: { shares: (password: string, except?: number) => boolean },
  { password, name, identity, id }: Pick<Checked, 'password' | 'name' | 'identity'> & { id?: number }) {
  if (password.trim().length < 4) return undefined;
  return easyToGuess({ password, name, identity }) ? 'weak' : town.shares(password, id) ? 'shared' : 'strong';
}

export function checkUp(list: Checked[], now = Date.now(), apart: Apart = []): Checkup {
  const doubles = twinsOf(list.map((login) => ({ sites: [], packages: [], ...login })), apart).map((group) => group.map(({ id }) => id));
  // One login saved twice isn't a password used twice, so only the first of each group counts below.
  const home = new Map(doubles.flatMap((ids, group) => ids.map((id) => [id, group] as const)));
  const spare = new Set(doubles.flatMap((ids) => ids.slice(1)));
  const users = new Map<string, number[]>();
  for (const { id, password } of list) users.set(password, [...users.get(password) ?? [], id]);
  return {
    twins: doubles,
    reused: [...users.values()].map((ids) => {
      const met = new Set<number>();
      return ids.filter((id) => {
        const group = home.get(id);
        return group === undefined || (!met.has(group) && !!met.add(group));
      });
    }).filter((ids) => ids.length > 1).sort((a, b) => b.length - a.length),
    weak: list.filter(easyToGuess).map(({ id }) => id).filter((id) => !spare.has(id)),
    old: list.filter(({ changedAt }) => changedAt && now - changedAt > twoYears).map(({ id }) => id).filter((id) => !spare.has(id)),
    checked: list.length,
  };
}
