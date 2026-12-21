import { nativeAutofill, type AutofillApp, type AutofillBridge, type VaultBridge } from './autofill';
import { sample, sampleSpaces, spaces, templates, type Friend, type Space } from '../pocket/model';

type Entry = { password: string; question?: string; answer?: string };
type RecordState = Omit<Entry, 'password'> & { value: string; note: boolean; misses: number; until: number };
type Binding = AutofillApp & { portrait: string };
type VaultDocument = {
  version: 1;
  friends: Friend[];
  rooms: Space[];
  records: [number, RecordState][];
  bindings: [number, Binding][];
  nextId?: number;
};

function emptyVault(): VaultDocument {
  return { version: 1, friends: [], rooms: [...spaces], records: [], bindings: [], nextId: 0 };
}

export const defaultResidents = 3;
export const maxNewResidents = 100;

function emptyResidents(start: number, space: number, count: number): Friend[] {
  return Array.from({ length: count }, (_, i) => ({
    id: start + i,
    name: 'New friend ' + (start + i + 1),
    identity: '',
    badge: '',
    space,
    sprite: 10_000 + Math.floor(Math.random() * 1_000_000),
    empty: true,
  }));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIndex(value: unknown, limit = 2_147_483_647): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < limit;
}

function isText(value: unknown): value is string {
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

function parseVault(payload: string): VaultDocument {
  const data: unknown = JSON.parse(payload);
  if (isObject(data) && Object.keys(data).length === 0) return emptyVault();
  if (
    !isObject(data) || data.version !== 1 ||
    !Array.isArray(data.friends) || !Array.isArray(data.rooms) || !data.rooms.length ||
    !Array.isArray(data.records) || !Array.isArray(data.bindings)
  ) throw new Error('Invalid vault data');

  const rooms = data.rooms;
  const ids = new Set<number>();
  if (!rooms.every((room) => isObject(room) && onlyKeys(room, ['name', 'theme']) &&
      isText(room.name) && isIndex(room.theme, templates.length)))
    throw new Error('Invalid vault rooms');
  for (const friend of data.friends) {
    if (!isObject(friend) || !isIndex(friend.id) || ids.has(friend.id)) throw new Error('Invalid resident ID');
    if (!onlyKeys(friend, ['id', 'name', 'identity', 'space', 'sprite', 'badge', 'head', 'marker', 'look',
      'note', 'empty', 'originRoom', 'originSprite'])) throw new Error('Invalid resident properties');
    if (!isText(friend.name)) throw new Error('Invalid resident name');
    if (friend.empty === true) {
      if (friend.identity !== '' || friend.badge !== '' || !!friend.note) throw new Error('Invalid blank resident');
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
      (friend.marker !== undefined && !isIndex(friend.marker, 5))) throw new Error('Invalid resident marker');
    if (friend.originRoom !== undefined && !isIndex(friend.originRoom, rooms.length)) throw new Error('Invalid resident origin');
    if (friend.originSprite !== undefined && !isIndex(friend.originSprite)) friend.originSprite = friend.sprite;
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
      typeof record.until !== 'number' || !Number.isSafeInteger(record.until) || record.until < 0
    ) throw new Error('Invalid vault record');
    records.set(id, record as RecordState);
  }
  if (data.friends.some((friend) => friend.empty
    ? records.has(friend.id)
    : !!friend.note !== records.get(friend.id)?.note))
    throw new Error('Incomplete vault records');
  if (data.nextId !== undefined &&
      (!isIndex(data.nextId, 2_147_483_648) || [...ids].some((id) => id >= (data.nextId as number))))
    throw new Error('Invalid vault identifier counter');
  const bindings = new Set<number>();
  for (const pair of data.bindings) {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid vault binding');
    const [id, app] = pair;
    const record = records.get(id);
    if (
      !record || record.note || record.question || bindings.has(id) ||
      !isObject(app) || !isText(app.packageName) || !isText(app.label) ||
      !isText(app.signers) || typeof app.portrait !== 'string'
    ) throw new Error('Invalid vault binding');
    bindings.add(id);
  }
  return data as unknown as VaultDocument;
}

export class DemoSession {
  private records = new Map<number, RecordState>();
  private bindings = new Map<number, AutofillApp | Binding>();
  private residents: Friend[];
  private districts = [...spaces];
  private vault?: { token: string; bridge: VaultBridge };
  private protectedSession = false;
  private autofillToken?: string;
  private cleared = false;
  private nextId = 0;

  constructor(
    ids: number[],
    private autofill?: AutofillBridge,
  ) {
    this.residents = [];
    if (ids.length) this.districts = [...sampleSpaces];
    ids.forEach((id) => this.add(id, { password: 'Sample-' + (id + 1) + '-Mango!' }));
    this.residents = sample.filter((friend) => ids.includes(friend.id));
  }

  static fromVault(token: string, payload: string, bridge = nativeAutofill()): DemoSession {
    if (
      !token || !bridge || typeof bridge.saveVault !== 'function' ||
      typeof bridge.closeVault !== 'function' || typeof bridge.vaultActive !== 'function'
    ) throw new Error('Protected vault unavailable');
    if (!bridge.vaultActive(token)) throw new Error('Protected vault locked');
    const document = parseVault(payload);
    const session = new DemoSession([], bridge);
    session.vault = { token, bridge: bridge as AutofillBridge & VaultBridge };
    session.protectedSession = true;
    session.residents = document.friends;
    session.districts = document.rooms;
    session.records = new Map(document.records);
    session.bindings = new Map(document.bindings);
    for (const friend of session.residents) session.nextId = Math.max(session.nextId, friend.id + 1);
    session.nextId = document.nextId ?? session.nextId;
    if (Object.keys(JSON.parse(payload)).length === 0 && !session.addEmptyResidents(0, defaultResidents)) {
      session.clear();
      throw new Error('Could not initialize protected Home');
    }
    return session;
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
    return this.active ? this.residents : [];
  }

  get rooms() {
    return this.active ? this.districts : [...spaces];
  }

  get nextResidentId() {
    return this.nextId;
  }

  private commit(
    records = this.records,
    friends = this.residents,
    rooms = this.districts,
    bindings = this.bindings,
    nextId = this.nextId,
  ) {
    if (!this.active) return false;
    if (this.vault) {
      try {
        const document: VaultDocument = {
          version: 1,
          friends,
          rooms,
          records: [...records],
          bindings: [...bindings].map(([id, app]) => [id, { ...app, portrait: 'portrait' in app ? app.portrait : '' }]),
          nextId,
        };
        const payload = JSON.stringify(document);
        // Never persist a state that cannot be reopened with the same schema.
        parseVault(payload);
        if (!this.vault.bridge.saveVault(this.vault.token, payload)) return false;
      } catch {
        return false;
      }
    }
    this.records = records;
    this.residents = friends;
    this.districts = rooms;
    this.bindings = bindings;
    this.nextId = nextId;
    return true;
  }

  addNote(id: number, body: string, question?: string, answer?: string, friend?: Friend) {
    if (body.length > 1500) return false;
    return this.store(id, body, { question, answer }, true, friend);
  }

  add(id: number, entry: Entry, friend?: Friend) {
    return this.store(id, entry.password, entry, false, friend);
  }

  private store(id: number, value: string, entry: Pick<Entry, 'question' | 'answer'>, note: boolean, friend?: Friend) {
    const current = this.residents.find((item) => item.id === id);
    if (
      !this.active || !isIndex(id) || this.records.has(id) ||
      !value.trim() || !!entry.question?.trim() !== !!entry.answer?.trim() ||
      (current && (!current.empty || !friend)) ||
      (friend && (friend.id !== id || friend.empty || !!friend.note !== note || !isIndex(friend.space, this.districts.length))) ||
      (this.persistent && ((!current && id !== this.nextId) || !friend))
    ) return false;
    const records = new Map(this.records);
    records.set(id, {
      value,
      note,
      question: entry.question?.trim() || undefined,
      answer: entry.answer?.trim() || undefined,
      misses: 0,
      until: 0,
    });
    return this.commit(
      records, friend ? (current
        ? this.residents.map((item) => item.id === id ? friend : item)
        : [...this.residents, friend]) : this.residents,
      this.districts, this.bindings, Math.max(this.nextId, id + 1),
    );
  }

  replaceFriend(friend: Friend) {
    if (!isIndex(friend.space, this.districts.length) ||
        !this.residents.some((item) => item.id === friend.id && !!item.empty === !!friend.empty)) return false;
    return this.commit(this.records, this.residents.map((item) => item.id === friend.id ? friend : item));
  }

  createRoom(room: Space) {
    if (!isText(room.name) || !isIndex(room.theme, templates.length) ||
        !isIndex(this.nextId + defaultResidents, 2_147_483_648)) return false;
    const friends = emptyResidents(this.nextId, this.districts.length, defaultResidents);
    return this.commit(this.records, [...this.residents, ...friends], [...this.districts, room],
      this.bindings, this.nextId + friends.length);
  }

  renameRoom(index: number, name: string) {
    const title = name.trim();
    if (!isIndex(index, this.districts.length) || !title || this.districts.some((room, i) =>
      index !== i && room.name.toLowerCase() === title.toLowerCase())) return false;
    return this.commit(this.records, this.residents, this.districts.map((room, i) =>
      i === index ? { ...room, name: title } : room));
  }

  deleteRoom(index: number) {
    if (index === 0 || !isIndex(index, this.districts.length)) return false;
    const friends = this.residents.map((friend) => ({
      ...friend,
      space: friend.space === index ? 0 : friend.space > index ? friend.space - 1 : friend.space,
      originRoom: friend.originRoom === index ? undefined : friend.originRoom !== undefined && friend.originRoom > index
        ? friend.originRoom - 1 : friend.originRoom,
      originSprite: friend.originRoom === index ? undefined : friend.originSprite,
    }));
    return this.commit(this.records, friends, this.districts.filter((_, i) => i !== index));
  }

  addEmptyResidents(room: number, count: number) {
    if (!isIndex(room, this.districts.length) || !Number.isInteger(count) || count < 1 ||
        count > maxNewResidents || !isIndex(this.nextId + count, 2_147_483_648)) return false;
    const friends = emptyResidents(this.nextId, room, count);
    return this.commit(this.records, [...this.residents, ...friends], this.districts, this.bindings, this.nextId + count);
  }

  changePassword(id: number, password: string) {
    const record = this.records.get(id);
    if (!record || record.note || !password.trim() || this.remaining(id)) return false;
    const records = new Map(this.records);
    records.set(id, { ...record, value: password });
    return this.commit(records);
  }

  deleteResident(id: number) {
    return this.deleteResidents([id]);
  }

  deleteResidents(ids: number[]) {
    if (!this.active || !ids.length || ids.some((id) => !this.residents.some((friend) => friend.id === id))) return false;
    const removed = new Set(ids);
    const records = new Map(this.records);
    const bindings = new Map(this.bindings);
    for (const id of removed) {
      records.delete(id);
      bindings.delete(id);
    }
    if (!this.commit(records, this.residents.filter((friend) => !removed.has(friend.id)), this.districts, bindings)) return false;
    if (!this.persistent && this.autofillToken) {
      try {
        for (const id of removed) this.autofill?.unbindAutofillLogin(this.autofillToken, id);
      } catch {
        this.clear();
        return false;
      }
    }
    return true;
  }

  clear() {
    if (this.cleared) return;
    this.cleared = true;
    this.records.clear();
    this.bindings.clear();
    this.residents = [];
    this.districts = [];
    const token = this.autofillToken;
    const vault = this.vault;
    this.autofillToken = undefined;
    this.vault = undefined;
    try {
      if (vault) vault.bridge.closeVault(vault.token);
      else if (token) this.autofill?.endAutofillSession(token);
    } catch {
      // In-memory state is already locked even if the native bridge fails.
    }
  }

  activateAutofill() {
    if (!this.active || this.persistent) return;
    this.autofill ??= nativeAutofill();
    if (!this.autofillToken) this.autofillToken = this.autofill?.beginAutofillSession() ?? undefined;
  }

  setAutofillBackground(background: boolean) {
    if (this.autofillToken) this.autofill?.setAutofillBackground(this.autofillToken, background);
  }

  get autofillAvailable() {
    return this.active && (this.persistent || !!this.autofillToken);
  }

  autofillApps() {
    try {
      return this.autofillAvailable ? (this.autofill?.listAutofillApps() ?? []) : [];
    } catch {
      return [];
    }
  }

  autofillBinding(id: number) {
    return this.active ? this.bindings.get(id) : undefined;
  }

  bindAutofill(id: number, resident: string, identity: string, app: AutofillApp, portrait = '') {
    const record = this.records.get(id);
    if (!this.autofillAvailable || !record || record.note || record.question) return false;
    if (this.persistent) {
      const current = this.autofillApps().find(
        (installed) => installed.packageName === app.packageName && installed.signers === app.signers,
      );
      if (!current || !current.signers) return false;
      const bindings = new Map(this.bindings);
      bindings.set(id, { ...current, portrait });
      return this.commit(this.records, this.residents, this.districts, bindings);
    }
    if (
      !this.autofillToken ||
      !this.autofill?.bindAutofillLogin(
        this.autofillToken, id, app.packageName, app.signers, resident, identity, record.value, portrait,
      )
    ) return false;
    this.bindings.set(id, app);
    return true;
  }

  unbindAutofill(id: number) {
    if (!this.active) return false;
    if (this.persistent) {
      const bindings = new Map(this.bindings);
      bindings.delete(id);
      return this.commit(this.records, this.residents, this.districts, bindings);
    }
    if (this.autofillToken) this.autofill?.unbindAutofillLogin(this.autofillToken, id);
    this.bindings.delete(id);
    return true;
  }

  remaining(id: number, now = Date.now()) {
    return Math.ceil(Math.max(0, (this.records.get(id)?.until ?? 0) - now) / 1000);
  }

  question(id: number) {
    return this.active ? this.records.get(id)?.question : undefined;
  }

  reveal(id: number, answer = '', now = Date.now()) {
    const record = this.records.get(id);
    if (!this.active || !record || this.remaining(id, now)) return { status: 'unavailable' } as const;
    if (record.answer && record.answer !== answer.trim()) {
      const misses = record.misses + 1;
      const running = misses >= 3;
      const records = new Map(this.records);
      records.set(id, { ...record, misses: running ? 0 : misses, until: running ? now + 60_000 : record.until });
      if (!this.commit(records)) {
        // Never allow repeated guesses against an unsaved throttle.
        this.clear();
        return { status: 'error' } as const;
      }
      return running ? { status: 'running' } as const : { status: 'wrong', left: 3 - misses } as const;
    }
    if (record.misses) {
      const records = new Map(this.records);
      records.set(id, { ...record, misses: 0 });
      if (!this.commit(records)) return { status: 'error' } as const;
    }
    return { status: 'visible', value: record.value } as const;
  }
}
