import {
  nativeVault, phoneTools, type AutofillApp, type BackupResult, type FoundBackup, type PasswordFile, type PractiseResult, type TakeOutResult,
  type VaultBridge,
} from './autofill';
import { checkUp } from './checkup';
import type { Found } from '../import/logins';
import { learnApart, mergeApart, newApart, toldApart, type Apart } from './apart';
import { likeness, Lookup, type Known, type Likeness } from './same';
import { isArrivals, newLook, roomToBuild, shownAs, spaces, templates, type Friend, type Space } from '../pocket/model';
import { at, freeIn, openSpots, settle, spotsPerPage, swap } from '../pocket/seating';
import {
  isIndex, isSite, isText, keptPasswords, longestMemo, longestName, parseVault, type LoginLinks, type Owner, type RecordState, type VaultDocument,
} from './vaultDocument';

// `different`: someone said it isn't the login it looks like.
// `places`: the apps and websites it is used in. A secret question stops filling, so they are left out then.
export type Places = { apps: AutofillApp[]; sites: string[] };
type Entry = { password: string; question?: string; answer?: string; memo?: string; different?: boolean; places?: Places };
// One login or note on its way in. `replaces` updates the password of someone already here.
// `earlier` holds other passwords found for the same login. They go under Earlier passwords.
export type Arrival = { found: Found; look: Pick<Friend, 'space' | 'sprite' | 'badge'>; replaces?: number; earlier?: string[];
  // Arrivals with the same number look alike, and someone said they are different.
  different?: number };
export type Match =
  // `left`: one like this waits in Recently deleted.
  | { kind: 'new'; left?: boolean }
  // `asks`: it has a secret question, so nothing is said about its password.
  // `extra`: the same password, with a website or details this login doesn't have yet.
  | { kind: 'here'; id: number; asks?: boolean; extra?: boolean }
  // Exactly like an earlier row.
  | { kind: 'twice'; of: number }
  // Here with another password.
  | { kind: 'changed'; id: number; like: Likeness }
  // Another password for the login in row `of`.
  | { kind: 'also'; of: number; like: Likeness };
/** A login that looks like one being saved. `same` is only told when it has no secret question. */
export type Twin = { friend: Friend; like: Likeness; asks: boolean; same?: boolean };
/** Whoever was moved, and the free character they traded places with, as they were before. */
export type Moved = Friend[];
export const keepDeletedMs = 30 * 24 * 60 * 60 * 1000;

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

// Newest first, each only once, and never the password in use.
function tidyEarlier(list: { value: string; replacedAt: number }[], current: string) {
  const seen = new Set([current]);
  const kept = [...list].sort((a, b) => b.replacedAt - a.replacedAt)
    .filter(({ value }) => !seen.has(value) && !!seen.add(value)).slice(0, keptPasswords);
  return kept.length ? kept : undefined;
}

// Both texts, unless one already says it all or they no longer fit.
function joined(old: string | undefined, more: string | undefined) {
  if (!old || !more || old.includes(more)) return old ?? more;
  const both = old + '\n\n' + more;
  return both.length <= longestMemo ? both : old;
}

// Harpoc didn't always write down when it started. The day it was installed is the earliest it can have been.
function began(now = Date.now()) {
  const installed = Math.floor(phoneTools()?.installedAt?.() ?? 0);
  return installed > 0 && installed < now ? installed : now;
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
  private apart: Apart = [];
  private revision = 0;
  private holder: Owner = { since: Date.now() };

  static fromVault(token: string, payload: string, bridge = nativeVault()): DemoSession {
    if (!token || !bridge) throw new Error('Protected vault unavailable');
    if (!bridge.vaultActive(token)) throw new Error('Protected vault locked');
    const document = parseVault(payload);
    const session = new DemoSession();
    // Saved along with whatever is saved next, so opening Harpoc writes nothing by itself.
    if (Object.keys(JSON.parse(payload)).length) session.holder = { since: began() };
    session.vault = { token, bridge };
    session.protectedSession = true;
    session.load(document);
    if (Object.keys(JSON.parse(payload)).length === 0 && !session.addEmptyResidents(0, spotsPerPage)) {
      session.clear();
      throw new Error('Could not initialize protected Home');
    }
    const expired = session.residents.filter(({ deletedAt }) => deletedAt && Date.now() - deletedAt > keepDeletedMs);
    if (expired.length) session.deleteForever(expired.map(({ id }) => id));
    return session;
  }

  private load(document: VaultDocument) {
    this.residents = settle(document.friends);
    this.districts = document.rooms;
    this.records = new Map(document.records);
    this.links = new Map(document.links);
    this.nextId = document.nextId;
    this.apart = document.apart ?? [];
    // An older backup knows nobody's name. Keep the one that is here.
    this.holder = document.owner ?? this.holder;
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
    return this.active ? this.districts.map(shownAs) : [...spaces];
  }

  /** Whose Harpoc this is, and since when. Only for their Harpoc ID. */
  get owner(): Owner | undefined {
    return this.active ? this.holder : undefined;
  }

  /** Nothing typed takes the name away again. */
  setName(text: string) {
    this.refresh();
    const name = text.replace(/\s+/g, ' ').trim();
    if (name.length > longestName) return false;
    if (name === (this.holder.name ?? '')) return this.active;
    return this.commit({ owner: { since: this.holder.since, ...(name ? { name } : {}) } });
  }

  get nextResidentId() {
    return this.nextId;
  }

  // Saves the whole document with these parts changed. Memory changes only after the save succeeds.
  private commit(change: Partial<Pick<VaultDocument, 'friends' | 'rooms' | 'nextId' | 'apart' | 'owner'>> & {
    records?: Map<number, RecordState>;
    links?: Map<number, LoginLinks>;
  }) {
    if (!this.active) return false;
    const {
      records = this.records, rooms = this.districts, links = this.links, nextId = this.nextId, owner = this.holder,
    } = change;
    const friends = settle(change.friends ?? this.residents);
    // Whoever is gone for good is forgotten here too.
    const apart = learnApart([], (change.apart ?? this.apart).map((ids) => ids.filter((id) => records.has(id))));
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
          ...(apart.length ? { apart } : {}),
          owner,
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
    this.apart = apart;
    this.holder = owner;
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
      ? this.residents.map((item) => item.id === id ? this.seated(friend, current) : item)
      : [...this.residents, at(friend, undefined)];
    const link = !note && !entry.question?.trim() ? this.withPlaces(undefined, entry.places) : undefined;
    return this.commit({ records, friends, nextId: Math.max(this.nextId, id + 1),
      ...(link ? { links: new Map(this.links).set(id, link) } : {}),
      ...(entry.different && !note ? { apart: this.different([{ ...friend, sites: link?.sites ?? [],
        packages: link?.apps.map(({ packageName }) => packageName) ?? [], id }]) } : {}) });
  }

  // Everyone keeps their spot, unless they move to another place.
  private seated(friend: Friend, before: Friend) {
    return at(friend, friend.space === before.space ? before.seat : undefined);
  }

  // Only real websites, and apps that are on this phone from the same maker as when they were chosen.
  private withPlaces(old: LoginLinks | undefined, places?: Places): LoginLinks | undefined {
    if (!this.fillAvailable || !places) return;
    const installed = places.apps.length ? this.apps() : [];
    const apps = places.apps.flatMap(({ packageName, signers }) => installed.filter((app) => app.signers && app.packageName === packageName && app.signers === signers))
      .map(({ packageName, label, signers }) => ({ packageName, label, signers }));
    const sites = places.sites.filter(isSite);
    if (!apps.length && !sites.length) return;
    const known = old ?? { portrait: '', apps: [], sites: [] };
    return { ...known, apps: [...known.apps.filter((app) => !apps.some(({ packageName }) => packageName === app.packageName)), ...apps],
      sites: [...new Set([...known.sites, ...sites])] };
  }

  // Everyone in one list differs from each other, and from whoever is here and looks like them.
  private different(...lists: (Known & { id: number })[][]) {
    if (!lists.length) return this.apart;
    const here = new Lookup(this.residents.filter(({ empty, note }) => !empty && !note).map((friend) => this.known(friend)));
    return learnApart(this.apart, lists.flatMap((list) => {
      const mine = new Set(list.map(({ id }) => id));
      const alike = new Set(list.flatMap((login) => here.find(login).map(({ item }) => item.friend.id)).filter((id) => !mine.has(id)));
      return newApart([...mine], [...alike]);
    }));
  }

  /** These look alike, but they are different logins. Nobody asks about them again. */
  tellApart(ids: number[]) {
    this.refresh();
    if (new Set(ids).size < 2 || !ids.every((id) => this.records.get(id)?.note === false)) return false;
    return this.commit({ apart: learnApart(this.apart, [ids]) });
  }

  replaceFriend(friend: Friend) {
    this.refresh();
    if (!isIndex(friend.space, this.districts.length) ||
        !this.residents.some((item) => item.id === friend.id && !!item.empty === !!friend.empty)) return false;
    return this.commit({ friends: this.residents.map((item) => item.id === friend.id ? this.seated(friend, item) : item) });
  }

  /** Another spot in the same place. Whoever sits there swaps. */
  moveTo(id: number, seat: number) {
    this.refresh();
    const friends = swap(this.residents, id, seat);
    return !!friends && this.commit({ friends });
  }

  /**
   * Moves a login or note to another place, where they take the spot of the first free character. That one goes to the
   * spot they had, so no place ever gets bigger or smaller by it. From New arrivals the free character simply leaves.
   * Without a free character the place is full. What comes back can be handed to `unsend`.
   */
  send(id: number, room: number): Moved | 'full' | undefined {
    this.refresh();
    const friend = this.friends.find((item) => item.id === id);
    if (!friend || friend.space === room || !isIndex(room, this.districts.length) || isArrivals(this.districts[room]!.name)) return;
    if (friend.empty) {
      // A free character needs an open spot, because there is nobody they could take over from.
      if (!openSpots(this.friends.filter(({ space }) => space === room))) return 'full';
      return this.commit({ friends: this.residents.map((item) => item === friend ? { ...at(item, undefined), space: room } : item) }) ? [friend] : undefined;
    }
    const free = freeIn(this.residents, room)[0];
    if (!free) return 'full';
    const fromLab = isArrivals(this.districts[friend.space]!.name);
    const friends = this.residents.flatMap((item) => item === friend ? [{ ...at(item, free.seat), space: room }]
      : item !== free ? [item] : fromLab ? [] : [{ ...at(item, friend.seat), space: friend.space }]);
    return this.commit({ friends }) ? [friend, free] : undefined;
  }

  /** Puts everyone who was moved back where they were. Whatever changed about them since then stays. */
  unsend(moved: Moved) {
    this.refresh();
    if (!moved.every(({ space }) => isIndex(space, this.districts.length)) || !this.friends.some(({ id }) => id === moved[0]!.id)) return false;
    const before = new Map(moved.map((friend) => [friend.id, friend]));
    const back = this.residents.map((item) => {
      const old = before.get(item.id);
      before.delete(item.id);
      return old ? { ...at(item, old.seat), space: old.space } : item;
    });
    return this.commit({ friends: [...back, ...[...before.values()].filter(({ empty }) => empty)] });
  }

  createRoom(room: Space) {
    this.refresh();
    if (!isText(room.name) || isArrivals(room.name) || !roomToBuild(this.districts) || !isIndex(room.theme, templates.length) ||
        !isIndex(this.nextId + spotsPerPage, 2_147_483_648)) return false;
    // A free character at every spot, so a new place is lively from the start.
    const friends = emptyResidents(this.nextId, this.districts.length, spotsPerPage);
    return this.commit({
      friends: [...this.residents, ...friends], rooms: [...this.districts, room], nextId: this.nextId + friends.length,
    });
  }

  renameRoom(index: number, name: string) {
    this.refresh();
    const title = name.trim();
    // The lab is found by its name, so it keeps it and nothing else gets it.
    if (!isIndex(index, this.districts.length) || !title || isArrivals(title) || isArrivals(this.districts[index]!.name) || this.districts.some((room, i) =>
      index !== i && room.name.toLowerCase() === title.toLowerCase())) return false;
    return this.commit({ rooms: this.districts.map((room, i) => i === index ? { ...room, name: title } : room) });
  }

  deleteRoom(index: number) {
    this.refresh();
    if (index === 0 || !isIndex(index, this.districts.length)) return false;
    // Logins and notes move to the first place. Free characters leave with theirs.
    const friends = this.residents.filter((friend) => !friend.empty || friend.space !== index).map((friend) => ({
      ...(friend.space === index ? at(friend, undefined) : friend),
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
        count > openSpots(this.friends.filter(({ space }) => space === room)) || !isIndex(this.nextId + count, 2_147_483_648)) return false;
    const friends = emptyResidents(this.nextId, room, count);
    return this.commit({ friends: [...this.residents, ...friends], nextId: this.nextId + count });
  }

  changePassword(id: number, password: string) {
    return this.edit(id, { password });
  }

  // Leave a value out to keep it. A login's links stay with it, and so do its last few passwords.
  // Empty extra details remove them.
  edit(id: number, changes: { name?: string; identity?: string; password?: string; memo?: string; different?: boolean; places?: Places }, now = Date.now()) {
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
    const names = { name: changes.name?.trim() ?? friend.name, identity: changes.identity?.trim() ?? friend.identity };
    const link = record.note || record.question ? undefined : this.withPlaces(this.links.get(id), changes.places);
    return this.commit({ records, friends: this.residents.map((item) => item.id === id ? { ...item, ...names } : item),
      ...(link ? { links: new Map(this.links).set(id, link) } : {}),
      ...(changes.different && !record.note ? { apart: this.different([{ ...this.known(friend), ...names, id }]) } : {}) });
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

  // What the rule for "is this the same login?" needs to know.
  private known(friend: Friend) {
    const links = this.links.get(friend.id);
    return { friend, record: this.records.get(friend.id)!, name: friend.name, identity: friend.identity,
      sites: links?.sites ?? [], packages: links?.apps.map(({ packageName }) => packageName) ?? [] };
  }

  /** What is already here, for each login found in a file. Never says anything about a password behind a secret question. */
  compare(list: Found[]): Match[] {
    this.refresh();
    const holders = (friends: Friend[]) => friends.filter(({ empty, note }) => !empty && !note).map((friend) => this.known(friend));
    const living = holders(this.friends);
    const here = new Lookup(living);
    const gone = new Lookup(holders(this.deleted));
    const noteKey = (name: string, body: string) => name.trim().toLowerCase() + '\n' + body;
    const notes = new Map(this.friends.filter(({ note }) => note)
      .map((friend) => [noteKey(friend.name, this.records.get(friend.id)!.value), friend.id]));
    const before = new Lookup<Found & { i: number }>();
    const seenNotes = new Map<string, number>();
    const result: Match[] = [];
    // The first row asking about each login that is here. Later rows join its question.
    const asking = new Map<number, number>();
    // Who ends up together, starting with the login that is here. Everyone has to fit with everyone,
    // or two websites could become one login.
    const together = new Map<string, Known[]>(living.map((item) => [`here ${item.friend.id}`, [item]]));
    const joins = (key: string, found: Found) => {
      const members = together.get(key) ?? [];
      if (!members.every((other) => likeness(other, found))) return false;
      together.set(key, [...members, found]);
      return true;
    };
    const root = (i: number): number => {
      const match = result[i]!;
      return match.kind === 'also' || match.kind === 'twice' ? root(match.of) : i;
    };
    const home = (i: number) => {
      const match = result[root(i)]!;
      return match.kind === 'here' || match.kind === 'changed' ? `here ${match.id}` : `new ${root(i)}`;
    };
    // The same password again can still bring a website or some details nobody has yet.
    const known = (id: number, { sites, memo }: Found): Match => {
      const mine = this.links.get(id)?.sites ?? [], text = memo.trim();
      const extra = (this.persistent && sites.some((site) => isSite(site) && !mine.includes(site))) || (!!text && !this.records.get(id)!.memo?.includes(text));
      return { kind: 'here', id, ...(extra ? { extra } : {}) };
    };
    const about = (id: number, like: Likeness, i: number): Match => {
      const first = asking.get(id);
      if (first !== undefined) return { kind: 'also', of: first, like };
      asking.set(id, i);
      return { kind: 'changed', id, like };
    };
    list.forEach((found, i) => {
      result.push(((): Match => {
        if (found.note) {
          const key = noteKey(found.name, found.password);
          const id = notes.get(key), first = seenNotes.get(key);
          if (id !== undefined) return { kind: 'here', id, ...(this.records.get(id)!.question ? { asks: true } : {}) };
          if (first !== undefined) return { kind: 'twice', of: first };
          seenNotes.set(key, i);
          return { kind: 'new' };
        }
        const rows = before.find(found);
        before.add({ ...found, i });
        const all = here.find(found);
        const surest = all.filter(({ like }) => like === all[0]!.like);
        const guarded = surest.find(({ item }) => item.record.question);
        const equal = surest.find(({ item }) => !item.record.question && item.record.value === found.password)?.item.friend.id;
        if (equal !== undefined && joins(`here ${equal}`, found)) return known(equal, found);
        for (const { item } of rows) {
          if (item.password !== found.password || !joins(home(item.i), found)) continue;
          const match = result[item.i]!;
          if (match.kind === 'here') return match.asks ? match : known(match.id, found);
          return { kind: 'twice', of: match.kind === 'twice' ? match.of : item.i };
        }
        if (guarded) return { kind: 'here', id: guarded.item.friend.id, asks: true };
        const first = surest[0];
        if (first && joins(`here ${first.item.friend.id}`, found)) return about(first.item.friend.id, first.like, i);
        for (const { item, like } of rows) {
          if (!joins(home(item.i), found)) continue;
          const of = root(item.i), match = result[of]!;
          if (match.kind !== 'here') return { kind: 'also', of, like };
          return match.asks ? match : about(match.id, like, i);
        }
        together.set(`new ${i}`, [found]);
        return gone.find(found).length ? { kind: 'new', left: true } : { kind: 'new' };
      })());
    });
    return result;
  }

  /** The login most like this one, for asking "is it the same?" before saving. Deleted ones come last. */
  twin(login: Known, { password, except }: { password?: string; except?: number } = {}): Twin | undefined {
    this.refresh();
    const apart = toldApart(this.apart);
    const matches = [this.friends, this.deleted].flatMap((friends) => friends.flatMap((friend): Twin[] => {
      if (friend.empty || friend.note || friend.id === except || (except !== undefined && apart(friend.id, except))) return [];
      const known = this.known(friend);
      const like = likeness(login, known);
      const asks = !!known.record.question;
      return like ? [{ friend, like, asks, ...(asks || password === undefined ? {} : { same: known.record.value === password }) }] : [];
    }));
    const rank = ({ friend, like, same }: Twin) => (friend.deletedAt ? 4 : 0) + (like === 'sure' ? 0 : 2) + (same ? 0 : 1);
    return matches.sort((a, b) => rank(a) - rank(b))[0];
  }

  /** The same question for a login that is saved already. */
  twinOf(id: number, changes: Partial<Pick<Known, 'name' | 'identity'>> = {}) {
    const friend = this.residents.find((item) => item.id === id);
    if (!friend || friend.empty || friend.note || !this.records.has(id)) return;
    const { name, identity, sites, packages } = this.known(friend);
    return this.twin({ name, identity, sites, packages, ...changes }, { except: id });
  }

  /** Gives a login that is here the password and details typed for its twin. Nothing typed is dropped. */
  updateFrom(id: number, password: string, memo = '', places?: Places) {
    this.refresh();
    const record = this.records.get(id);
    if (!record || record.question) return false;
    const more = memo.trim();
    return this.edit(id, { password, places, ...(more && !record.memo?.includes(more) ? { memo: [record.memo, more].filter(Boolean).join('\n\n') } : {}) });
  }

  /** Makes several logins one. The one whose password is right stays and learns everything the others knew. They wait in Recently deleted. */
  join(ids: number[], keep: number, now = Date.now()) {
    this.refresh();
    const records = new Map(this.records);
    const links = new Map(this.links);
    const kept = records.get(keep);
    const others = [...new Set(ids)].filter((id) => id !== keep);
    if (!kept || !others.length || [keep, ...others].some((id) => {
      const record = records.get(id);
      return !record || record.note || record.question || !this.friends.some((friend) => friend.id === id);
    })) return false;
    const earlier = [...kept.oldPasswords ?? []];
    const memos = kept.memo ? [kept.memo] : [];
    const known = links.get(keep) ?? { portrait: '', apps: [], sites: [] };
    let { apps, sites } = known;
    for (const id of others) {
      const { value, memo, oldPasswords = [] } = records.get(id)!;
      earlier.push({ value, replacedAt: now }, ...oldPasswords);
      if (memo && !memos.some((text) => text.includes(memo))) memos.push(memo);
      const link = links.get(id);
      apps = [...apps, ...(link?.apps ?? []).filter((app) => !apps.some(({ packageName }) => packageName === app.packageName))];
      sites = [...new Set([...sites, ...link?.sites ?? []])];
    }
    const memo = memos.join('\n\n');
    // Never cut details short. Someone has to shorten them first.
    if (memo.length > longestMemo) return false;
    const oldPasswords = tidyEarlier(earlier, kept.value);
    records.set(keep, { ...kept, memo: memo || undefined, oldPasswords });
    if (apps.length || sites.length) links.set(keep, { ...known, apps, sites });
    return this.commit({ records, links, apart: mergeApart(this.apart, keep, others), ...this.without(others, (friend) => ({ ...friend, deletedAt: now })) });
  }

  /** Is there room for these details, on top of the ones a login has? */
  hasRoom(id: number, memo: string) {
    const text = memo.trim();
    return !text || !!joined(this.records.get(id)?.memo, text)?.includes(text);
  }

  /** Moves everyone in with one single save: all of them or none. New places in `build` start without free characters, so newcomers are easy to spot. */
  bring(list: Arrival[], build: Space[] = [], now = Date.now()) {
    this.refresh();
    const rooms = [...this.districts, ...build];
    if (!this.active || !list.length || !build.every((room) => isText(room.name) && isIndex(room.theme, templates.length))) return false;
    let nextId = this.nextId;
    const friends = [...this.residents];
    const records = new Map(this.records);
    const links = new Map(this.links);
    const installed = this.fillAvailable && list.some(({ found }) => found.packages.length) ? this.apps() : [];
    const told = new Map<number, (Known & { id: number })[]>();
    for (const { found, look, replaces, earlier = [], different } of list) {
      const older = earlier.map((value) => ({ value, replacedAt: now }));
      if (!isText(found.password) || !isText(found.name) || !isText(found.identity) || !isIndex(look.space, rooms.length)) return false;
      const id = replaces ?? nextId++;
      const old = records.get(id);
      const memo = found.memo.trim() || undefined;
      if (replaces !== undefined) {
        if (!old || old.note || old.question || !this.friends.some((friend) => friend.id === id)) return false;
        const next = withPassword(old, found.password, now);
        records.set(id, { ...next, memo: joined(old.memo, memo), oldPasswords: tidyEarlier([...next.oldPasswords ?? [], ...older], next.value) });
      } else {
        if (different !== undefined && !found.note) told.set(different, [...told.get(different) ?? [], { ...found, id }]);
        friends.push({ id, name: found.name, identity: found.identity, ...look, ...(found.note ? { note: true } : {}) });
        records.set(id, { value: found.password, note: !!found.note, misses: 0, until: 0,
          ...(found.note ? {} : { memo, changedAt: found.changedAt ?? now, oldPasswords: tidyEarlier(older, found.password) }) });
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
    return this.commit({ friends, rooms, records, links, nextId, apart: this.different(...told.values()) });
  }

  /** Does another login use this password? Those behind a secret question stay out of it, as in the check-up. */
  shares(password: string, except?: number) {
    this.refresh();
    return this.friends.some(({ id, note, empty }) => {
      const record = this.records.get(id);
      return id !== except && !note && !empty && !!record && !record.question && record.value === password;
    });
  }

  // Logins behind a secret question are left out, because a shared password would give theirs away.
  checkup(now = Date.now()) {
    this.refresh();
    return checkUp(this.friends.flatMap(({ id, name, identity, note, empty }) => {
      const record = this.records.get(id);
      const links = this.links.get(id);
      return note || empty || !record || record.question ? [] : [{ id, name, identity, password: record.value, changedAt: record.changedAt,
        sites: links?.sites ?? [], packages: links?.apps.map(({ packageName }) => packageName) ?? [] }];
    }), now, this.apart);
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
    return this.commit(this.without(ids, (friend) => friend.empty ? undefined : { ...friend, deletedAt: now }));
  }

  // A login that leaves makes way for a free character at the same spot, so a place keeps as many people as it had
  // and somebody new can move in. In New arrivals nobody takes over, and a free character that leaves is not replaced.
  private without(ids: number[], leave: (friend: Friend) => Friend | undefined) {
    const gone = new Set(ids);
    let nextId = this.nextId;
    const spare = (room: number) => this.residents.filter(({ id, space, empty, seat }) => space === room && empty && seat === undefined && !gone.has(id)).length;
    const waiting = new Map<number, number>();
    const next: Friend[] = [];
    for (const friend of this.residents) {
      if (!gone.has(friend.id)) { next.push(friend); continue; }
      const left = leave(friend);
      if (left) next.push(left);
      if (friend.empty || friend.deletedAt || friend.seat === undefined || isArrivals(this.districts[friend.space]!.name)) continue;
      const here = waiting.get(friend.space) ?? spare(friend.space);
      waiting.set(friend.space, here - 1);
      // Somebody who waits out of sight takes the spot by themselves.
      if (here <= 0) next.push({ ...emptyResidents(nextId++, friend.space, 1)[0]!, seat: friend.seat });
    }
    return isIndex(nextId, 2_147_483_648) ? { friends: next, nextId } : { friends: next.filter(({ id }) => id < this.nextId), nextId: this.nextId };
  }

  restore(ids: number[]) {
    this.refresh();
    if (!ids.length || ids.some((id) => !this.deleted.some((friend) => friend.id === id))) return false;
    const logins = new Set(this.friends.filter(({ empty }) => !empty).map(({ space, seat }) => space + '/' + seat));
    return this.commit({ friends: this.residents.map((friend) => {
      if (!ids.includes(friend.id)) return friend;
      const { deletedAt: _, ...kept } = friend;
      // Back at their old spot, unless another login lives there by now.
      return logins.has(friend.space + '/' + friend.seat) ? at(kept, undefined) : kept;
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
    return this.commit({ records, links, ...this.without([...removed], () => undefined) });
  }

  clear() {
    if (this.cleared) return;
    this.cleared = true;
    this.records.clear();
    this.links.clear();
    this.residents = [];
    this.districts = [];
    this.apart = [];
    this.holder = { since: 0 };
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

  // For search: every website and app a login is used in. Looked up in the list only, never shown in town.
  placesOf(id: number) {
    const links = this.fillsIn(id);
    return links ? [...links.sites, ...links.apps.map(({ label }) => label)] : [];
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

  /** The website in what someone typed or pasted, if it can be used. */
  cleanSite(address: string) {
    const site = this.siteOf(address);
    return site && isSite(site) ? site : undefined;
  }

  // Accepts what people type or paste. Returns the site that was saved.
  addSite(id: number, address: string, portrait?: string) {
    const site = this.cleanSite(address);
    if (!site) return;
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
      return info ? { time: info.time, changes: Math.max(0, this.revision - info.revision), older: !!info.older } : undefined;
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
  async openBackup(chosen = false): Promise<FoundBackup> {
    try {
      return (this.fillAvailable && (await this.vault!.bridge.openBackup?.(this.vault!.token, chosen))) || { result: 'failed' };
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

  /** What was copied last, only when someone asks to paste it. */
  pasted() {
    return this.active ? phoneTools()?.pasteText?.() ?? '' : '';
  }

  /** True when what was pasted was still copied, and is cleared now. Anything copied since stays. */
  forgetPasted() {
    return !!phoneTools()?.forgetCopied?.();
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

  /** How many logins and notes ask a secret question first. */
  get guarded() {
    return this.friends.filter(({ id }) => this.records.get(id)?.question).length;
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
