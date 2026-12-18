// The encrypted evaluation setting is independent of any account or note.
export type LockSetting = 'biometrics' | 'symbols' | 'device';
export type LockStore = { read: () => string | null; write: (value: string) => void };
export function readLock(store: LockStore) {
  const value = store.read();
  if (value === null) return { method: 'device' as const };
  if (value === 'biometrics') return { method: 'biometrics' as const };
  return { method: 'symbols' as const, lock: new SymbolLock(store, value) };
}
// Keep the sequence, confirmation and partial attempts outside React state.
export class SymbolLock {
  private code?: number[];
  private draft?: number[];
  private attempt: number[] = [];
  private misses = 0;
  private until = 0;

  constructor(
    private store?: LockStore,
    saved?: string,
  ) {
    if (saved === undefined) return;
    const data = JSON.parse(saved);
    if (
      !Array.isArray(data.code) ||
      data.code.length !== 4 ||
      !data.code.every((n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 6) ||
      !Number.isInteger(data.misses) ||
      data.misses < 0 ||
      data.misses > 2 ||
      !Number.isSafeInteger(data.until) ||
      data.until < 0
    )
      throw Error('Invalid lock settings');
    this.code = data.code;
    this.misses = data.misses;
    this.until = data.until;
  }
  private commit(code: number[], misses: number, until: number) {
    this.store?.write(JSON.stringify({ code, misses, until }));
    this.code = code;
    this.misses = misses;
    this.until = until;
  }

  get mode() {
    return this.code ? 'enter' : this.draft ? 'confirm' : 'choose';
  }
  get count() {
    return this.attempt.length;
  }
  seconds(now: number) {
    return Math.max(0, Math.ceil((this.until - now) / 1000));
  }
  cancel() {
    this.attempt = [];
    this.draft = undefined;
  }
  undo() {
    this.attempt.pop();
  }
  press(symbol: number, now: number) {
    if (this.seconds(now) || !Number.isInteger(symbol) || symbol < 0 || symbol >= 6) return 'blocked';
    this.attempt.push(symbol);
    if (this.count < 4) return 'partial';
    const entry = this.attempt;
    this.attempt = [];
    const match = this.code ?? this.draft;
    if (!match) {
      this.draft = entry;
      return 'confirm';
    }
    if (!match.every((v, i) => v === entry[i])) {
      this.draft = undefined;
      if (this.code) {
        const pause = this.misses === 2;
        this.commit(this.code, pause ? 0 : this.misses + 1, pause ? now + 60_000 : 0);
        if (pause) return 'blocked';
      }
      return 'retry';
    }
    if (!this.code || this.misses || this.until) this.commit(match, 0, 0);
    this.cancel();
    return 'open';
  }
}
