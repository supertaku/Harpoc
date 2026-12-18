// Fictional data only. No persistence, global singleton or navigation state.
type Entry = { password: string; question?: string; answer?: string };
type RecordState = Omit<Entry, 'password'> & { value: string } & { misses: number; until: number };

export class DemoSession {
  private records = new Map<number, RecordState>();

  constructor(ids: number[]) {
    ids.forEach((id) => this.add(id, { password: 'Sample-' + (id + 1) + '-Mango!' }));
  }

  addNote(id: number, body: string, question?: string, answer?: string) {
    if (body.length > 1500) return false;
    return this.store(id, body, { question, answer });
  }

  add(id: number, entry: Entry) {
    return this.store(id, entry.password, entry);
  }

  private store(id: number, value: string, entry: Pick<Entry, 'question' | 'answer'>) {
    if (this.records.has(id) || !value.trim() || !!entry.question?.trim() !== !!entry.answer?.trim())
      return false;
    this.records.set(id, {
      value,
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
    return { status: 'visible', value: record.value } as const;
  }
}
