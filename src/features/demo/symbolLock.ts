// Evaluation only. A fresh process starts with a new, unconfigured lock.
// Keep the sequence, confirmation and partial attempts outside React state.
export class SymbolLock {
  private code?: number[];
  private draft?: number[];
  private attempt: number[] = [];
  private misses = 0;
  private until = 0;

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
      if (this.code && ++this.misses >= 3) {
        this.until = now + 60_000;
        this.misses = 0;
        return 'blocked';
      }
      return 'retry';
    }
    this.code = match;
    this.misses = 0;
    this.cancel();
    return 'open';
  }
}
