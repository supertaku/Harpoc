import type { Match } from '../demo/session';
import { keptPasswords, longestMemo } from '../demo/vaultDocument';
import type { Choice } from './arrange';
import type { Found, Skipped } from './logins';

export type Row = { found: Found; match: Match; i: number };
/** One login with several passwords. The first row speaks for it; `id` is the login that is here already. */
export type Question = { rows: Row[]; id?: number; unsure: boolean;
  // More passwords than the login here can remember, so they never become one.
  crowded: boolean };
/** Keep the one here, use the password in one row, or keep everyone as different logins. */
export type Answer = 'here' | 'all' | number;

// Whole texts only. Half a recovery code is worse than none.
function details(list: Found[]) {
  const texts = [...new Set(list.map(({ memo }) => memo.trim()).filter(Boolean))];
  let memo = '', cut = false;
  for (const text of texts) {
    if (memo.includes(text)) continue;
    const next = memo ? `${memo}\n\n${text}` : text;
    if (next.length <= longestMemo) memo = next;
    else cut = true;
  }
  return { memo, cut };
}
const each = (list: Found[], part: (found: Found) => string[]) => [...new Set(list.flatMap(part))];
const merged = (list: Found[]) => ({ sites: each(list, ({ sites }) => sites), packages: each(list, ({ packages }) => packages) });

/** A login listed twice with one password becomes one row that knows everything both did.
 *  New ones with more passwords than one login can remember simply move in apart. There is nothing to ask. */
export function gather(list: Found[], matches: Match[]): Row[] {
  const again = new Map<number, Found[]>();
  matches.forEach((match, i) => { if (match.kind === 'twice') again.set(match.of, [...again.get(match.of) ?? [], list[i]!]); });
  const size = new Map<number, number>();
  for (const match of matches) if (match.kind === 'also') size.set(match.of, (size.get(match.of) ?? 1) + 1);
  const apart = (match: Match) => match.kind === 'also' && matches[match.of]!.kind === 'new' && size.get(match.of)! > keptPasswords + 1;
  return list.map((found, i) => {
    const all = [found, ...again.get(i) ?? []];
    return { i, match: apart(matches[i]!) ? { kind: 'new' as const } : matches[i]!, found: all.length > 1 && !found.note ? { ...found, ...merged(all), memo: details(all).memo } : found };
  });
}

export function questionsIn(rows: Row[]): Question[] {
  const more = new Map<number, Row[]>();
  for (const row of rows) if (row.match.kind === 'also') more.set(row.match.of, [...more.get(row.match.of) ?? [], row]);
  return rows.flatMap((row) => {
    const { match } = row, others = more.get(row.i) ?? [];
    if (match.kind !== 'changed' && !(match.kind === 'new' && others.length)) return [];
    const all = [row, ...others], known = match.kind === 'changed';
    return [{ rows: all, ...(known ? { id: match.id } : {}), crowded: all.length + (known ? 1 : 0) > keptPasswords + 1,
      unsure: all.some((item) => 'like' in item.match && item.match.like === 'maybe') }];
  });
}

/** Nothing here changes unless someone asks. New ones that may be different stay apart; one account uses the password changed last. */
export function firstAnswer({ rows, id, unsure, crowded }: Question): Answer {
  if (id !== undefined) return 'here';
  if (unsure || crowded) return 'all';
  return rows.reduce((best, row) => ((row.found.changedAt ?? 0) > (best.found.changedAt ?? 0) ? row : best)).i;
}

export function answerFor({ rows, id, crowded }: Question, answer: Answer): Choice[] {
  if (answer === 'here') return [];
  if (answer === 'all' || crowded) return rows.map(({ found }) => ({ found, different: rows[0]!.i }));
  const chosen = rows.find(({ i }) => i === answer) ?? rows[0]!;
  const others = rows.filter((row) => row !== chosen).map(({ found }) => found);
  const { memo, cut } = details([chosen.found, ...others]);
  return [{
    found: { ...chosen.found, ...merged([chosen.found, ...others]), memo },
    ...(cut ? { cut } : {}),
    ...(others.length ? { earlier: others.map(({ password }) => password) } : {}),
    ...(id === undefined ? {} : { replaces: id }),
  }];
}

/** Who stays in the notes or the file, so nobody deletes the only copy without knowing. */
export function leftBehind({ rows, skipped, ticked, questions, answers }: {
  rows: Row[]; skipped: Skipped[]; ticked: Set<number>; questions: Question[]; answers: Map<number, Answer>;
}) {
  const asked = new Set(questions.map((question) => question.rows[0]!.i));
  return [
    ...skipped.map(({ name }) => name),
    ...rows.flatMap(({ found: { name, memo }, match, i }) => {
      if (match.kind === 'new') return ticked.has(i) || asked.has(i) ? [] : [name];
      if (match.kind === 'twice') return rows[match.of]!.found.memo.includes(memo.trim()) ? [] : [`${name} (its details were too long)`];
      if (match.kind !== 'here') return [];
      return match.asks ? [`${name} (it has a secret question)`] : match.extra && !ticked.has(i) ? [`${name} (new details)`] : [];
    }),
    ...questions.filter((question) => (answers.get(question.rows[0]!.i) ?? firstAnswer(question)) === 'here')
      .map(({ rows }) => `${rows[0]!.found.name} (I kept the password that was here)`),
  ];
}
