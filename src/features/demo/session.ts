// Fictional data only. No persistence, global singleton or navigation state.
type Entry = { password: string; question?: string; answer?: string };
type RecordState = Entry & { misses: number; until: number };

export class DemoSession {
  private records = new Map<number, RecordState>();

  constructor(ids: number[]) {
    ids.forEach((id) => this.add(id, { password: 'Sample-' + (id + 1) + '-Mango!' }));
  }

  add(id: number, entry: Entry) {
    if (this.records.has(id) || !entry.password.trim() || !!entry.question?.trim() !== !!entry.answer?.trim())
      return false;
    this.records.set(id, {
      password: entry.password,
      question: entry.question?.trim(),
      answer: entry.answer?.trim(),
      misses: 0,
      until: 0,
    });
    return true;
  }

  clear() {
    this.records.clear();
  }

  remaining(id: number, now = Date.now()) {
    return Math.ceil(Math.max(0, (this.records.get(id)?.until ?? 0) - now) / 1000);
  }

  question(id: number) {
    return this.records.get(id)?.question;
  }

  reveal(id: number, answer = '', now = Date.now()) {
    const record = this.records.get(id);
    if (!record || this.remaining(id, now)) return { status: 'unavailable' } as const;
    if (record.answer && record.answer !== answer.trim()) {
      if (++record.misses < 3) return { status: 'wrong', left: 3 - record.misses } as const;
      record.until = now + 60_000;
      record.misses = 0;
      return { status: 'running' } as const;
    }
    record.misses = 0;
    return { status: 'visible', value: record.password } as const;
  }
}
