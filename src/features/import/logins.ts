import { marks } from '../pocket/badgeLibrary';
import type { Table } from './table';

export const noUsername = 'No username';
const longestNote = 1500;
const longestDetails = 10_000;

export type Found = {
  name: string;
  identity: string;
  password: string;
  memo: string;
  // Owner part of each website, such as example.com.
  sites: string[];
  packages: string[];
  changedAt?: number;
  // `password` holds the note itself.
  note?: boolean;
};
export type Skipped = { name: string; why: 'noPassword' | 'tooLong' };
export type Columns = {
  password?: number; name?: number; address?: number; code?: number; changed?: number; kind?: number;
  // The first filled one wins.
  identity: number[];
  // Joined together.
  memo: number[];
};

// What password apps call their columns.
const called = {
  password: ['password', 'login_password', 'pass'],
  name: ['name', 'title', 'item name', 'account name', 'account'],
  address: ['url', 'login_uri', 'website', 'web site', 'website address', 'urls', 'uri', 'site', 'login url'],
  identity: ['username', 'login_username', 'user name', 'login', 'login name', 'user', 'username2', 'username3', 'email', 'e-mail'],
  memo: ['note', 'notes', 'extra', 'comments', 'comment', 'fields'],
  code: ['totp', 'login_totp', 'otpauth', 'otpsecret', 'otpurl', 'otp'],
  changed: ['timepasswordchanged'],
  kind: ['type'],
} as const;

export function matchColumns(header: string[]): Columns {
  const titles = header.map((title) => title.trim().toLowerCase());
  const all = (names: readonly string[]) => names.map((name) => titles.indexOf(name)).filter((i) => i >= 0);
  const one = (names: readonly string[]) => all(names)[0];
  return {
    password: one(called.password), name: one(called.name), address: one(called.address), code: one(called.code),
    changed: one(called.changed), kind: one(called.kind), identity: all(called.identity), memo: all(called.memo),
  };
}
/** Enough to go on without asking which column is which. */
export const understood = ({ password, identity, address, name }: Columns) =>
  password !== undefined && (identity.length > 0 || address !== undefined || name !== undefined);

const capital = (word: string) => marks.find((mark) => mark.toLowerCase() === word.toLowerCase()) ?? word.charAt(0).toUpperCase() + word.slice(1);
const siteName = (site: string) => capital(site.split('.')[0]!);
const appName = (pkg: string) => capital(pkg.split('.').filter((part) => !/^(com|org|net|ph|co|android|app|apps|mobile)$/.test(part)).at(-1) ?? pkg);

/** Turns rows into logins and notes. `owner` gives example.com for any address on it, or nothing. */
export function readLogins({ rows }: Table, columns: Columns, owner: (address: string) => string | null) {
  const found: Found[] = [], skipped: Skipped[] = [];
  let codes = 0;
  for (const row of rows) {
    const cell = (i?: number) => (i === undefined ? '' : row[i] ?? '');
    const addresses = cell(columns.address).split(/[\s,]+(?=[a-z]+:\/\/)/i).map((part) => part.trim()).filter(Boolean);
    const packages = [...new Set(addresses.flatMap((part) => /^android(?:app)?:\/\/(?:[^@/]*@)?([\w.]+)/i.exec(part)?.[1] ?? []))];
    const web = addresses.filter((part) => !/^android/i.test(part));
    const sites = [...new Set(web.flatMap((part) => owner(part.replace(/^http:/i, 'https:').replace(/[?#].*$/s, '')) ?? []))];
    const identity = columns.identity.map((i) => cell(i).trim()).find(Boolean) ?? '';
    const memo = columns.memo.map((i) => cell(i).trim()).filter(Boolean).join('\n\n');
    const password = cell(columns.password);
    const written = cell(columns.name).trim();
    // Browsers use the bare web address as the name.
    const plain = !written || (sites[0] && !/\s/.test(written) && owner(written) === sites[0]);
    const name = ((plain ? sites[0] ? siteName(sites[0]) : packages[0] && appName(packages[0]) : written) || written || identity || 'Login').slice(0, 80);
    if (cell(columns.code).trim()) codes++;
    const secureNote = /^https?:\/\/sn\/?$/i.test(web[0] ?? '');
    if (!password.trim()) {
      const note = secureNote || /note/i.test(cell(columns.kind)) || (memo && !identity && !addresses.length && !/card|identity|alias/i.test(cell(columns.kind)));
      if (note && memo && memo.length <= longestNote)
        found.push({ name: written || 'Note', identity: 'Private note', password: memo, memo: '', sites: [], packages: [], note: true });
      else skipped.push({ name, why: note && memo ? 'tooLong' : 'noPassword' });
      continue;
    }
    if (memo.length > longestDetails) {
      skipped.push({ name, why: 'tooLong' });
      continue;
    }
    const changed = Number(cell(columns.changed));
    found.push({
      name, identity: identity || noUsername, password, memo, sites, packages,
      ...(Number.isSafeInteger(changed) && changed > 0 ? { changedAt: changed } : {}),
    });
  }
  return { found, skipped, codes };
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const shared = (a: readonly string[], b: readonly string[]) => a.some((item) => b.includes(item));
type Known = Pick<Found, 'name' | 'identity' | 'sites' | 'packages'>;
/** The same account: one username at one website, app or name. */
export const sameAccount = (a: Known, b: Known) => same(a.identity, b.identity) &&
  (shared(a.sites, b.sites) || shared(a.packages, b.packages) || same(a.name, b.name));
