import {
  nativeVault, type AutofillApp, type BackupResult, type FoundBackup, type PasswordFile, type PractiseResult, type TakeOutResult,
  type VaultBridge,
} from './autofill';
import { checkUp } from './checkup';
import { sameAccount, type Found } from '../import/logins';
import { company } from '../pocket/activities';
import { newLook, spaces, templates, type Friend, type Space } from '../pocket/model';
import {
  isIndex, isSite, isText, keptPasswords, longestMemo, parseVault, type LoginLinks, type RecordState, type VaultDocument,
} from './vaultDocument';

type Entry = { password: string; question?: string; answer?: string; memo?: string };
// One login or note on its way in. `replaces` updates the password of someone already here.
export type Arrival = { found: Found; look: Pick<Friend, 'space' | 'sprite' | 'badge'>; replaces?: number };
export type Match = { kind: 'new' | 'here' | 'twice' } | { kind: 'changed'; id: number };
export const keepDeletedMs = 30 * 24 * 60 * 60 * 1000;

export const maxNewResidents = 100;

function emptyResidents(start: number, space: number, count: number): Friend[] {
  return Array.from({ length: count }, (_, i) => ({
    id: start + i,
    name: 'New character ' + (start + i + 1),
    identity: '',
    badge: '',
    space,
    sprite: newLook(),
    empty: true,
  }));
}

// The password it replaces is kept, in case the website never saved the new one.
function withPassword(record: RecordState, value: string, now: number): RecordState {
  if (value === record.value || record.note) return { ...record, value };
  const oldPasswords = [{ value: record.value, replacedAt: now }, ...record.oldPasswords ?? []].slice(0, keptPasswords);
  return { ...record, value, changedAt: now, oldPasswords };
}

export class DemoSession {
  private records = new Map<number, RecordState>();
  private links = new Map<number, LoginLinks>();
  private residents: Friend[] = [];
  private districts = [...spaces];
  private vault?: { token: string; bridge: VaultBridge };
  private protectedSession = false;
  private cleared = false;
  private nextId = 0;
  private revision = 0;

  static fromVault(token: string, payload: string, bridge = nativeVault()): DemoSession {
    if (!token || !bridge) throw new Error('Protected vault unavailable');
    if (!bridge.vaultActive(token)) throw new Error('Protected vault locked');
    const document = parseVault(payload);
    const session = new DemoSession();
    session.vault = { token, bridge };
    session.protectedSession = true;
    session.load(document);
    if (Object.keys(JSON.parse(payload)).length === 0 && !session.addEmptyResidents(0, company(document.rooms[0]!.theme))) {
      session.clear();
      throw new Error('Could not initialize protected Home');
    }
    const expired = session.residents.filter(({ deletedAt }) => deletedAt && Date.now() - deletedAt > keepDeletedMs);
    if (expired.length) session.deleteForever(expired.map(({ id }) => id));
    return session;
  }

  private load(document: VaultDocument) {
    this.residents = document.friends;
    this.districts = document.rooms;
    this.records = new Map(document.records);
    this.links = new Map(document.links);
    this.nextId = document.nextId;
    this.revision = document.revision;
  }

  // A login may be saved or remembered from another app's sign-in screen while this session is open.
  refresh() {
    if (!this.active || !this.vault) return false;
    try {
      const { bridge, token } = this.vault;
      if (!bridge.vaultChanged(token)) return false;
      const payload = bridge.reloadVault(token);
      if (!payload) throw new Error('Reload failed');
      this.load(parseVault(payload));
      return true;
    } catch {
      this.clear();
      return false;
    }
  }

  get persistent() {
    return this.protectedSession;
  }

  get active() {
    if (this.cleared) return false;
    if (!this.vault) return true;
    try {
      return this.vault.bridge.vaultActive(this.vault.token);
    } catch {
      return false;
    }
  }

  get friends() {
    return this.active ? this.residents.filter(({ deletedAt }) => !deletedAt) : [];
  }

  get deleted() {
    return this.active ? this.residents.filter(({ deletedAt }) => deletedAt)
      .sort((a, b) => b.deletedAt! - a.deletedAt!) : [];
  }

  get rooms() {
    return this.active ? this.districts : [...spaces];
  }

  get nextResidentId() {
    return this.nextId;
  }

  // Saves the whole document with these parts changed. Memory changes only after the save succeeds.
  private commit(change: Partial<Pick<VaultDocument, 'friends' | 'rooms' | 'nextId'>> & {
    records?: Map<number, RecordState>;
    links?: Map<number, LoginLinks>;
  }) {
    if (!this.active) return false;
    const {
      records = this.records, friends = this.residents, rooms = this.districts, links = this.links, nextId = this.nextId,
    } = change;
    if (this.vault) {
      try {
        const document: VaultDocument = {
          version: 3,
          revision: this.revision + 1,
          friends,
          rooms,
          records: [...records],
          links: [...links],
          nextId,
        };
        const payload = JSON.stringify(document);
        // Never persist a state that cannot be reopened with the same schema.
        parseVault(payload);
        const result = this.vault.bridge.saveVault(this.vault.token, payload);
        if (result === 'stale') this.refresh();
        if (result !== 'saved') return false;
        this.revision = document.revision;
      } catch {
        return false;
      }
    }
    this.records = records;
    this.residents = friends;
    this.districts = rooms;
    this.links = links;
    this.nextId = nextId;
    return true;
  }

  addNote(id: number, body: string, question: string | undefined, answer: string | undefined, friend: Friend) {
    if (body.length > 1500) return false;
    return this.store(id, body, { question, answer }, true, friend);
  }

  add(id: number, entry: Entry, friend: Friend) {
    return this.store(id, entry.password, entry, false, friend);
  }

  private store(id: number, value: string, entry: Omit<Entry, 'password'>, note: boolean, friend: Friend) {
    this.refresh();
    const current = this.residents.find((item) => item.id === id);
    if (
      !this.active || !isIndex(id) || this.records.has(id) ||
      !value.trim() || (entry.memo?.length ?? 0) > longestMemo || !!entry.question?.trim() !== !!entry.answer?.trim() ||
      (current && !current.empty) ||
      friend.id !== id || friend.empty || !!friend.note !== note || !isIndex(friend.space, this.districts.length) ||
      (this.persistent && !current && id !== this.nextId)
    ) return false;
    const records = new Map(this.records);
    records.set(id, {
      value,
      note,
      question: entry.question?.trim() || undefined,
      answer: entry.answer?.trim() || undefined,
      misses: 0,
      until: 0,
      ...(note ? {} : { memo: entry.memo?.trim() || undefined, changedAt: Date.now() }),
    });
    const friends = !friend ? this.residents : current
      ? this.residents.map((item) => item.id === id ? friend : item)
      : [...this.residents, friend];
    return this.commit({ records, friends, nextId: Math.max(this.nextId, id + 1) });
  }

  replaceFriend(friend: Friend) {
    this.refresh();
    if (!isIndex(friend.space, this.districts.length) ||
        !this.residents.some((item) => item.id === friend.id && !!item.empty === !!friend.empty)) return false;
    return this.commit({ friends: this.residents.map((item) => item.id === friend.id ? friend : item) });
  }

  createRoom(room: Space) {
    this.refresh();
    if (!isText(room.name) || !isIndex(room.theme, templates.length) ||
        !isIndex(this.nextId + company(room.theme), 2_147_483_648)) return false;
    // Enough free characters for everything there is to do, so a new place is lively from the start.
    const friends = emptyResidents(this.nextId, this.districts.length, company(room.theme));
    return this.commit({
      friends: [...this.residents, ...friends], rooms: [...this.districts, room], nextId: this.nextId + friends.length,
    });
  }

  renameRoom(index: number, name: string) {
    this.refresh();
    const title = name.trim();
    if (!isIndex(index, this.districts.length) || !title || this.districts.some((room, i) =>
      index !== i && room.name.toLowerCase() === title.toLowerCase())) return false;
    return this.commit({ rooms: this.districts.map((room, i) => i === index ? { ...room, name: title } : room) });
  }

  deleteRoom(index: number) {
    this.refresh();
    if (index === 0 || !isIndex(index, this.districts.length)) return false;
    // Logins and notes move to the first place. Free characters leave with theirs.
    const friends = this.residents.filter((friend) => !friend.empty || friend.space !== index).map((friend) => ({
      ...friend,
      space: friend.space === index ? 0 : friend.space > index ? friend.space - 1 : friend.space,
      originRoom: friend.originRoom === index ? undefined : friend.originRoom !== undefined && friend.originRoom > index
        ? friend.originRoom - 1 : friend.originRoom,
      originSprite: friend.originRoom === index ? undefined : friend.originSprite,
    }));
    return this.commit({ friends, rooms: this.districts.filter((_, i) => i !== index) });
  }

  addEmptyResidents(room: number, count: number) {
    this.refresh();
    if (!isIndex(room, this.districts.length) || !Number.isInteger(count) || count < 1 ||
        count > maxNewResidents || !isIndex(this.nextId + count, 2_147_483_648)) return false;
    const friends = emptyResidents(this.nextId, room, count);
    return this.commit({ friends: [...this.residents, ...friends], nextId: this.nextId + count });
  }

  changePassword(id: number, password: string) {
    return this.edit(id, { password });
  }

  // Leave a value out to keep it. A login's links stay with it, and so do its last few passwords.
  // Empty extra details remove them.
  edit(id: number, changes: { name?: string; identity?: string; password?: string; memo?: string }, now = Date.now()) {
    this.refresh();
    const record = this.records.get(id);
    const friend = this.friends.find((item) => item.id === id);
    const values = [changes.name, changes.identity, changes.password].filter((value) => value !== undefined);
    if (!record || !friend || !(values.length || changes.memo !== undefined) || !values.every(isText) || this.remaining(id) ||
      (record.note && (changes.identity !== undefined || changes.memo !== undefined)) ||
      (changes.memo?.length ?? 0) > longestMemo) return false;
    const records = new Map(this.records);
    const next = changes.password === undefined ? { ...record } : withPassword(record, changes.password, now);
    if (changes.memo !== undefined) next.memo = changes.memo.trim() || undefined;
    records.set(id, next);
    return this.commit({ records, friends: this.residents.map((item) => item.id === id ? {
      ...item, name: changes.name?.trim() ?? item.name, identity: changes.identity?.trim() ?? item.identity,
    } : item) });
  }

  // Taking the question away needs its answer. Adding one also stops filling, so saved places to fill go too.
  removeQuestion(id: number, answer: string) {
    const result = this.reveal(id, answer);
    if (result.status !== 'visible') return result.status;
    const record = this.records.get(id)!;
    const records = new Map(this.records);
    records.set(id, { ...record, question: undefined, answer: undefined, misses: 0, until: 0 });
    return this.commit({ records }) ? 'removed' as const : 'error' as const;
  }

  addQuestion(id: number, question: string, answer: string) {
    this.refresh();
    const record = this.records.get(id);
    if (!record || record.question || !question.trim() || !answer.trim() ||
      !this.friends.some((item) => item.id === id)) return false;
    const records = new Map(this.records);
    const links = new Map(this.links);
    records.set(id, { ...record, question: question.trim(), answer: answer.trim(), misses: 0, until: 0 });
    links.delete(id);
    return this.commit({ records, links });
  }

  /** What is already here, for each login found in a file. Never says anything about one behind a secret question. */
  compare(list: Found[]): Match[] {
    this.refresh();
    const here = this.friends.filter(({ empty }) => !empty).map((friend) => {
      const links = this.links.get(friend.id);
      return { ...friend, record: this.records.get(friend.id)!, sites: links?.sites ?? [], packages: links?.apps.map(({ packageName }) => packageName) ?? [] };
    });
    return list.map((found, i) => {
      const before = list.slice(0, i).some((other) => !!other.note === !!found.note && other.password === found.password && sameAccount(other, found));
      if (before) return { kind: 'twice' };
      const matches = here.filter((friend) => !!friend.note === !!found.note && sameAccount(friend, found));
      if (matches.some(({ record }) => record.question || record.value === found.password)) return { kind: 'here' };
      const other = matches[0];
      return other && !found.note ? { kind: 'changed', id: other.id } : { kind: 'new' };
    });
  }

  /** Moves everyone in with one single save: all of them or none. New places come first in `build`. */
  bring(list: Arrival[], build: Space[] = [], now = Date.now()) {
    this.refresh();
    const rooms = [...this.districts, ...build];
    if (!this.active || !list.length || !build.every((room) => isText(room.name) && isIndex(room.theme, templates.length))) return false;
    let nextId = this.nextId;
    const friends = [...this.residents];
    build.forEach((room, i) => {
      const free = emptyResidents(nextId, this.districts.length + i, company(room.theme));
      nextId += free.length;
      friends.push(...free);
    });
    const records = new Map(this.records);
    const links = new Map(this.links);
    const installed = this.fillAvailable && list.some(({ found }) => found.packages.length) ? this.apps() : [];
    for (const { found, look, replaces } of list) {
      if (!isText(found.password) || !isText(found.name) || !isText(found.identity) || !isIndex(look.space, rooms.length)) return false;
      const id = replaces ?? nextId++;
      const old = records.get(id);
      const memo = found.memo.trim() || undefined;
      if (replaces !== undefined) {
        if (!old || old.note || old.question || !this.friends.some((friend) => friend.id === id)) return false;
        records.set(id, { ...withPassword(old, found.password, now), memo: old.memo ?? memo });
      } else {
        friends.push({ id, name: found.name, identity: found.identity, ...look, ...(found.note ? { note: true } : {}) });
        records.set(id, { value: found.password, note: !!found.note, misses: 0, until: 0,
          ...(found.note ? {} : { memo, changedAt: found.changedAt ?? now }) });
      }
      const apps = installed.filter(({ packageName, signers }) => signers && found.packages.includes(packageName))
        .map(({ packageName, label, signers }) => ({ packageName, label, signers }));
      const sites = found.sites.filter(isSite);
      if (!found.note && this.persistent && (apps.length || sites.length)) {
        const known = links.get(id) ?? { portrait: '', apps: [], sites: [] };
        links.set(id, { ...known, apps: [...known.apps, ...apps.filter((app) => !known.apps.some(({ packageName }) => packageName === app.packageName))],
          sites: [...new Set([...known.sites, ...sites])] });
      }
    }
    if (!isIndex(nextId, 2_147_483_648)) return false;
    return this.commit({ friends, rooms, records, links, nextId });
  }

  // Logins behind a secret question are left out, because a shared password would give theirs away.
  checkup(now = Date.now()) {
    this.refresh();
    return checkUp(this.friends.flatMap(({ id, name, identity, note, empty }) => {
      const record = this.records.get(id);
      return note || empty || !record || record.question ? [] : [{ id, name, identity, password: record.value, changedAt: record.changedAt }];
    }), now);
  }

  deleteResident(id: number) {
    return this.deleteResidents([id]);
  }

  // Logins and notes wait in Recently deleted. A character that holds nothing simply leaves.
  deleteResidents(ids: number[], now = Date.now()) {
    this.refresh();
    if (!ids.length || ids.some((id) => !this.friends.some((friend) => friend.id === id))) return false;
    const removed = new Set(ids);
    if (!this.persistent) return this.erase(removed);
    return this.commit({ friends: this.residents
      .filter((friend) => !removed.has(friend.id) || !friend.empty)
      .map((friend) => removed.has(friend.id) ? { ...friend, deletedAt: now } : friend) });
  }

  restore(ids: number[]) {
    this.refresh();
    if (!ids.length || ids.some((id) => !this.deleted.some((friend) => friend.id === id))) return false;
    return this.commit({ friends: this.residents.map((friend) => {
      if (!ids.includes(friend.id)) return friend;
      const { deletedAt: _, ...kept } = friend;
      return kept;
    }) });
  }

  deleteForever(ids: number[]) {
    this.refresh();
    if (!ids.length || ids.some((id) => !this.deleted.some((friend) => friend.id === id))) return false;
    return this.erase(new Set(ids));
  }

  private erase(removed: Set<number>) {
    const records = new Map(this.records);
    const links = new Map(this.links);
    for (const id of removed) {
      records.delete(id);
      links.delete(id);
    }
    return this.commit({ records, friends: this.residents.filter((friend) => !removed.has(friend.id)), links });
  }

  clear() {
    if (this.cleared) return;
    this.cleared = true;
    this.records.clear();
    this.links.clear();
    this.residents = [];
    this.districts = [];
    const vault = this.vault;
    this.vault = undefined;
    try {
      vault?.bridge.closeVault(vault.token);
    } catch {
      // In-memory state is already locked even if the native bridge fails.
    }
  }

  get fillAvailable() {
    return this.active && this.persistent;
  }

  apps() {
    try {
      return this.fillAvailable ? this.vault!.bridge.listAutofillApps() : [];
    } catch {
      return [];
    }
  }

  fillsIn(id: number): LoginLinks | undefined {
    return this.active ? this.links.get(id) : undefined;
  }

  private relink(id: number, change: (links: LoginLinks) => LoginLinks | undefined) {
    this.refresh();
    const record = this.records.get(id);
    if (!this.fillAvailable || !record || record.note || record.question ||
      !this.friends.some((friend) => friend.id === id)) return false;
    const next = change(this.links.get(id) ?? { portrait: '', apps: [], sites: [] });
    if (!next) return false;
    const links = new Map(this.links);
    links.set(id, next);
    return this.commit({ links });
  }

  // Small pictures so a login is recognisable on Android's sign-in screens. One save for all.
  setPortraits(portraits: Map<number, string>) {
    this.refresh();
    if (!this.fillAvailable) return false;
    const links = new Map(this.links);
    for (const [id, portrait] of portraits) {
      const record = this.records.get(id);
      const old = links.get(id);
      if (!record || record.note || record.question || !portrait || old?.portrait === portrait) continue;
      links.set(id, { apps: [], sites: [], ...old, portrait });
    }
    if ([...links].every(([id, link]) => this.links.get(id) === link)) return true;
    return this.commit({ links });
  }

  addApp(id: number, app: AutofillApp, portrait?: string) {
    const current = this.apps().find(
      (installed) => installed.packageName === app.packageName && installed.signers === app.signers,
    );
    if (!current?.signers) return false;
    const { packageName, label, signers } = current;
    return this.relink(id, (links) => ({
      ...links, portrait: portrait ?? links.portrait,
      apps: [...links.apps.filter((item) => item.packageName !== packageName), { packageName, label, signers }],
    }));
  }

  removeApp(id: number, packageName: string) {
    return this.relink(id, (links) => ({ ...links, apps: links.apps.filter((item) => item.packageName !== packageName) }));
  }

  // Accepts what people type or paste. Returns the site that was saved.
  addSite(id: number, address: string, portrait?: string) {
    const site = this.siteOf(address);
    if (!site || !isSite(site)) return;
    const saved = this.relink(id, (links) => ({
      ...links, portrait: portrait ?? links.portrait, sites: [...links.sites.filter((item) => item !== site), site],
    }));
    return saved ? site : undefined;
  }

  removeSite(id: number, site: string) {
    return this.relink(id, (links) => ({ ...links, sites: links.sites.filter((item) => item !== site) }));
  }

  // Changes saved since the last backup, or undefined when there has never been one.
  get backedUp() {
    try {
      const info = this.fillAvailable ? this.vault!.bridge.backupInfo?.() : undefined;
      return info ? { time: info.time, changes: Math.max(0, this.revision - info.revision) } : undefined;
    } catch {
      return undefined;
    }
  }

  async saveBackup(): Promise<BackupResult> {
    try {
      return (this.fillAvailable && (await this.vault!.bridge.saveBackup?.(this.vault!.token))) || 'failed';
    } catch {
      return 'failed';
    }
  }

  // Opens and checks a backup. Nothing changes until useBackup.
  async openBackup(): Promise<FoundBackup> {
    try {
      return (this.fillAvailable && (await this.vault!.bridge.openBackup?.(this.vault!.token))) || { result: 'failed' };
    } catch {
      return { result: 'failed' };
    }
  }

  useBackup() {
    try {
      return !!this.fillAvailable && !!this.vault!.bridge.useBackup?.(this.vault!.token) && this.refresh();
    } catch {
      return false;
    }
  }

  async openPasswords(): Promise<PasswordFile> {
    try {
      return (this.fillAvailable && (await this.vault!.bridge.openPasswordFile?.(this.vault!.token))) || { result: 'failed' };
    } catch {
      return { result: 'failed' };
    }
  }

  deletePasswords() {
    try {
      return !!this.fillAvailable && !!this.vault!.bridge.deletePasswordFile?.(this.vault!.token);
    } catch {
      return false;
    }
  }

  // The owner part of a web address, such as example.com.
  siteOf(address: string) {
    try {
      return this.vault?.bridge.readSite(address) ?? null;
    } catch {
      return null;
    }
  }

  /** Saves every login as a plain file other apps can read. Android asks for the master password first. */
  async takeOut(): Promise<TakeOutResult> {
    try {
      return (this.fillAvailable && (await this.vault!.bridge.takeOut?.(this.vault!.token))) || 'failed';
    } catch {
      return 'failed';
    }
  }

  async practise(): Promise<PractiseResult> {
    try {
      return (this.persistent && (await this.vault!.bridge.practise?.(this.vault!.token))) || 'failed';
    } catch {
      return 'failed';
    }
  }

  async changeMaster() {
    try {
      return !!this.fillAvailable && !!(await this.vault!.bridge.changeMaster?.());
    } catch {
      return false;
    }
  }

  remaining(id: number, now = Date.now()) {
    return Math.ceil(Math.max(0, (this.records.get(id)?.until ?? 0) - now) / 1000);
  }

  question(id: number) {
    return this.active ? this.records.get(id)?.question : undefined;
  }

  // What a login card may say before anything is shown.
  about(id: number) {
    const record = this.active ? this.records.get(id) : undefined;
    return { memo: !!record?.memo, old: record?.oldPasswords?.length ?? 0, changedAt: record?.changedAt };
  }

  // Extra details and earlier passwords are as private as the password, and need the same answer.
  extras(id: number, answer = '') {
    if (this.reveal(id, answer).status !== 'visible') return;
    const { memo = '', oldPasswords = [] } = this.records.get(id)!;
    return { memo, oldPasswords };
  }

  forgetOldPasswords(id: number) {
    this.refresh();
    const record = this.records.get(id);
    if (!record?.oldPasswords || !this.friends.some((friend) => friend.id === id)) return false;
    return this.commit({ records: new Map(this.records).set(id, { ...record, oldPasswords: undefined }) });
  }

  reveal(id: number, answer = '', now = Date.now()) {
    this.refresh();
    const record = this.records.get(id);
    if (!this.active || !record || this.remaining(id, now)) return { status: 'unavailable' } as const;
    if (record.answer && record.answer !== answer.trim()) {
      const misses = record.misses + 1;
      const running = misses >= 3;
      const records = new Map(this.records);
      records.set(id, { ...record, misses: running ? 0 : misses, until: running ? now + 60_000 : record.until });
      if (!this.commit({ records })) {
        // Never allow repeated guesses against an unsaved throttle.
        this.clear();
        return { status: 'error' } as const;
      }
      return running ? { status: 'running' } as const : { status: 'wrong', left: 3 - misses } as const;
    }
    if (record.misses) {
      const records = new Map(this.records);
      records.set(id, { ...record, misses: 0 });
      if (!this.commit({ records })) return { status: 'error' } as const;
    }
    return { status: 'visible', value: record.value } as const;
  }
}
