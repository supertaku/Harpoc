import type { AutofillApp } from './autofill';
import { markers, spaces, templates, type Friend, type Space } from '../pocket/model';
import { mostSpots } from '../pocket/seating';

export type OldPassword = { value: string; replacedAt: number };
export type RecordState = {
  value: string; question?: string; answer?: string; note: boolean; misses: number; until: number;
  // Logins only: extra details, when the password last changed, and the passwords before it, newest first.
  memo?: string; changedAt?: number; oldPasswords?: OldPassword[];
};
export const keptPasswords = 5;
export const longestMemo = 10_000;
// Whose Harpoc this is, for their Harpoc ID. `since` is when it began to look after their logins.
export type Owner = { since: number; name?: string };
export const longestName = 40;
export type LoginLinks = { portrait: string; apps: AutofillApp[]; sites: string[] };
// Kotlin applies the same rules in VaultFormat.kt. Both run tests/vault-samples/samples.json.
export type VaultDocument = {
  version: 3;
  revision: number;
  friends: Friend[];
  rooms: Space[];
  records: [number, RecordState][];
  links: [number, LoginLinks][];
  nextId: number;
  // Logins someone said are different. Only a hint, so a damaged one is left out instead of locking anyone out.
  apart?: number[][];
  // Only for the card, so a damaged one is left out as well.
  owner?: Owner;
};

function emptyVault(): VaultDocument {
  return { version: 3, revision: 0, friends: [], rooms: [...spaces], records: [], links: [], nextId: 0 };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isIndex(value: unknown, limit = 2_147_483_647): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < limit;
}

export function isText(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim();
}

function onlyKeys(value: Record<string, unknown>, keys: string[]) {
  return Object.keys(value).every((key) => keys.includes(key));
}

function validAppearance(value: unknown) {
  if (value === undefined) return true;
  if (!isObject(value)) return false;
  return onlyKeys(value, [
    'id', 'bodyAssetId', 'topAssetId', 'pantsAssetId', 'footwearAssetId', 'eyeAssetId', 'outfitAssetId',
    'hairAssetIds', 'accessoryAssetIds', 'paletteSelections',
  ]) && ['id', 'bodyAssetId', 'topAssetId', 'pantsAssetId', 'footwearAssetId'].every(
    (key) => typeof value[key] === 'string',
  ) && ['eyeAssetId', 'outfitAssetId'].every(
    (key) => value[key] === undefined || typeof value[key] === 'string',
  ) && ['hairAssetIds', 'accessoryAssetIds'].every((key) => {
    const list = value[key];
    return list === undefined || (Array.isArray(list) && list.every((item) => typeof item === 'string'));
  }) && (value.paletteSelections === undefined ||
    (isObject(value.paletteSelections) && Object.values(value.paletteSelections).every((item) => typeof item === 'string')));
}

const sitePattern = /^(?=.{3,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

// Shape only. The list of shared web endings lives in Kotlin and is never needed to open logins.
export function isSite(value: unknown): value is string {
  return typeof value === 'string' && sitePattern.test(value) && !/^[0-9]+$/.test(value.slice(value.lastIndexOf('.') + 1));
}

function isApp(value: unknown): value is AutofillApp {
  return isObject(value) && isText(value.packageName) && isText(value.label) && isText(value.signers);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isDate(value: unknown) {
  return isCount(value) && value > 0;
}

function validExtras({ note, memo, changedAt, oldPasswords }: Record<string, unknown>) {
  if (note && [memo, changedAt, oldPasswords].some((value) => value !== undefined)) return false;
  return (memo === undefined || (isText(memo) && memo.length <= longestMemo)) &&
    (changedAt === undefined || isDate(changedAt)) &&
    (oldPasswords === undefined || (Array.isArray(oldPasswords) && oldPasswords.length > 0 &&
      oldPasswords.length <= keptPasswords && oldPasswords.every((old) => isObject(old) &&
        onlyKeys(old, ['value', 'replacedAt']) && isText(old.value) && isDate(old.replacedAt))));
}

function isOwner(value: unknown): value is Owner {
  return isObject(value) && onlyKeys(value, ['since', 'name']) && isDate(value.since) &&
    (value.name === undefined || (isText(value.name) && value.name.length <= longestName));
}

export function parseVault(payload: string): VaultDocument {
  const data: unknown = JSON.parse(payload);
  if (isObject(data) && Object.keys(data).length === 0) return emptyVault();
  if (
    !isObject(data) || (data.version !== 1 && data.version !== 2 && data.version !== 3) ||
    !Array.isArray(data.friends) || !Array.isArray(data.rooms) || !data.rooms.length ||
    !Array.isArray(data.records) || !Array.isArray(data.version === 1 ? data.bindings : data.links) ||
    (data.version !== 1 && (!isCount(data.revision) ||
      !onlyKeys(data, ['version', 'revision', 'friends', 'rooms', 'records', 'links', 'nextId', 'apart', 'owner'])))
  ) throw new Error('Invalid vault data');
  // Version 3 only added the optional extras of a login, so version 2 needs no other change.
  const latest = data.version !== 1;

  const rooms = data.rooms;
  const ids = new Set<number>();
  if (!rooms.every((room) => isObject(room) && onlyKeys(room, ['name', 'theme']) &&
      isText(room.name) && isIndex(room.theme, templates.length)))
    throw new Error('Invalid vault rooms');
  for (const friend of data.friends) {
    if (!isObject(friend) || !isIndex(friend.id) || ids.has(friend.id)) throw new Error('Invalid resident ID');
    if (!onlyKeys(friend, ['id', 'name', 'identity', 'space', 'sprite', 'badge', 'head', 'marker', 'look',
      'note', 'empty', 'originRoom', 'originSprite', ...(latest ? ['deletedAt', 'seat'] : [])])) throw new Error('Invalid resident properties');
    if (!isText(friend.name)) throw new Error('Invalid resident name');
    if (friend.empty === true) {
      if (friend.identity !== '' || friend.badge !== '' || !!friend.note || friend.deletedAt !== undefined) throw new Error('Invalid blank resident');
    } else {
      if (!isText(friend.identity)) throw new Error('Invalid resident identity');
      if (!isText(friend.badge)) throw new Error('Invalid resident badge');
    }
    if ((friend.empty !== undefined && typeof friend.empty !== 'boolean') ||
      (friend.note !== undefined && typeof friend.note !== 'boolean')) throw new Error('Invalid resident type');
    if (!isIndex(friend.space, rooms.length)) throw new Error('Invalid resident space');
    // The sprite is a cosmetic random seed. Older lab builds allowed seeds
    // outside the signed index range. Never lose a login over a missing outfit.
    if (!isIndex(friend.sprite)) friend.sprite = 10_000 + (friend.id % 1_000_000);
    if ((friend.head !== undefined && typeof friend.head !== 'string') ||
      (friend.marker !== undefined && !isIndex(friend.marker, markers.length))) throw new Error('Invalid resident marker');
    if (friend.originRoom !== undefined && !isIndex(friend.originRoom, rooms.length)) throw new Error('Invalid resident origin');
    if (friend.originSprite !== undefined && !isIndex(friend.originSprite)) friend.originSprite = friend.sprite;
    // Only where they sit. They get another spot when this one makes no sense.
    if (friend.seat !== undefined && !isIndex(friend.seat, mostSpots)) delete friend.seat;
    if (friend.deletedAt !== undefined && (!isCount(friend.deletedAt) || !friend.deletedAt)) throw new Error('Invalid resident type');
    if (!validAppearance(friend.look)) throw new Error('Invalid resident outfit');
    ids.add(friend.id);
  }
  const records = new Map<number, RecordState>();
  for (const pair of data.records) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid vault record');
    const [id, record] = pair;
    if (
      !isIndex(id) || !ids.has(id) || records.has(id) || !isObject(record) ||
      !isText(record.value) || typeof record.note !== 'boolean' ||
      (record.question !== undefined && !isText(record.question)) ||
      (record.answer !== undefined && !isText(record.answer)) ||
      !!record.question !== !!record.answer || !isIndex(record.misses, 3) ||
      typeof record.until !== 'number' || !Number.isSafeInteger(record.until) || record.until < 0 || !validExtras(record)
    ) throw new Error('Invalid vault record');
    records.set(id, record as RecordState);
  }
  if (data.friends.some((friend) => friend.empty
    ? records.has(friend.id)
    : !!friend.note !== records.get(friend.id)?.note))
    throw new Error('Incomplete vault records');
  if ((latest || data.nextId !== undefined) &&
      (!isIndex(data.nextId, 2_147_483_648) || [...ids].some((id) => id >= (data.nextId as number))))
    throw new Error('Invalid vault identifier counter');
  const linked = new Set<number>();
  const claim = (id: unknown) => {
    const record = isIndex(id) ? records.get(id) : undefined;
    if (!record || record.note || record.question || linked.has(id as number)) throw new Error('Invalid vault link');
    linked.add(id as number);
  };
  if (!latest) {
    // Harpoc 0.6 kept one app per login. Nothing is written until the next save succeeds.
    const links = (data.bindings as unknown[]).map((pair): [number, LoginLinks] => {
      if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid vault link');
      const [id, app] = pair;
      claim(id);
      if (!isApp(app) || typeof (app as Partial<LoginLinks>).portrait !== 'string') throw new Error('Invalid vault link');
      const { packageName, label, signers } = app;
      return [id, { portrait: (app as unknown as LoginLinks).portrait, apps: [{ packageName, label, signers }], sites: [] }];
    });
    return {
      version: 3, revision: 0, friends: data.friends, rooms: data.rooms as Space[], records: data.records, links,
      nextId: (data.nextId as number | undefined) ?? Math.max(-1, ...ids) + 1,
    };
  }
  for (const pair of data.links as unknown[]) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid vault link');
    const [id, link] = pair;
    claim(id);
    if (!isObject(link) || !onlyKeys(link, ['portrait', 'apps', 'sites']) || typeof link.portrait !== 'string' ||
      !Array.isArray(link.apps) || !Array.isArray(link.sites) ||
      !link.apps.every((app) => isApp(app) && onlyKeys(app, ['packageName', 'label', 'signers'])) ||
      new Set(link.apps.map((app) => app.packageName)).size !== link.apps.length ||
      !link.sites.every(isSite) || new Set(link.sites).size !== link.sites.length
    ) throw new Error('Invalid vault link');
  }
  const { apart, owner, ...rest } = data;
  const told = Array.isArray(apart) && apart.length > 0 && apart.every((group) => Array.isArray(group) && group.length > 1 &&
    new Set(group).size === group.length && group.every((id) => isIndex(id) && records.get(id)?.note === false));
  return { ...rest, ...(told ? { apart } : {}), ...(isOwner(owner) ? { owner } : {}), version: 3 } as unknown as VaultDocument;
}
