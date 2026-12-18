import { nativeAutofill, type AutofillApp, type AutofillBridge } from './autofill';

// Fictional data only. No persistence, global UI singleton or navigation state.
type Entry = { password: string; question?: string; answer?: string };
type RecordState = Omit<Entry, 'password'> & { value: string; note: boolean; misses: number; until: number };

export class DemoSession {
  private records = new Map<number, RecordState>();
  private bindings = new Map<number, AutofillApp>();
  private autofillToken?: string;
  private cleared = false;

  constructor(
    ids: number[],
    private autofill?: AutofillBridge,
  ) {
    ids.forEach((id) => this.add(id, { password: 'Sample-' + (id + 1) + '-Mango!' }));
  }

  addNote(id: number, body: string, question?: string, answer?: string) {
    if (body.length > 1500) return false;
    return this.store(id, body, { question, answer }, true);
  }

  add(id: number, entry: Entry) {
    return this.store(id, entry.password, entry, false);
  }

  private store(id: number, value: string, entry: Pick<Entry, 'question' | 'answer'>, note: boolean) {
    if (
      this.cleared ||
      this.records.has(id) ||
      !value.trim() ||
      !!entry.question?.trim() !== !!entry.answer?.trim()
    )
      return false;
    this.records.set(id, {
      value,
      note,
      question: entry.question?.trim(),
      answer: entry.answer?.trim(),
      misses: 0,
      until: 0,
    });
    return true;
  }

  clear() {
    this.cleared = true;
    this.records.clear();
    this.bindings.clear();
    if (this.autofillToken) this.autofill?.endAutofillSession(this.autofillToken);
    this.autofillToken = undefined;
  }

  activateAutofill() {
    if (this.cleared) return;
    this.autofill ??= nativeAutofill();
    if (!this.autofillToken) this.autofillToken = this.autofill?.beginAutofillSession() ?? undefined;
  }

  setAutofillBackground(background: boolean) {
    if (this.autofillToken) this.autofill?.setAutofillBackground(this.autofillToken, background);
  }

  get autofillAvailable() {
    return !!this.autofillToken;
  }

  autofillApps() {
    return this.autofillToken ? (this.autofill?.listAutofillApps() ?? []) : [];
  }

  autofillBinding(id: number) {
    return this.bindings.get(id);
  }

  bindAutofill(id: number, resident: string, identity: string, app: AutofillApp, portrait = '') {
    const record = this.records.get(id);
    if (!this.autofillToken || !record || record.note || record.question) return false;
    if (
      !this.autofill?.bindAutofillLogin(
        this.autofillToken,
        id,
        app.packageName,
        app.signers,
        resident,
        identity,
        record.value,
        portrait,
      )
    )
      return false;
    this.bindings.set(id, app);
    return true;
  }

  unbindAutofill(id: number) {
    if (this.autofillToken) this.autofill?.unbindAutofillLogin(this.autofillToken, id);
    this.bindings.delete(id);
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
