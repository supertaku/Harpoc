import { groups, questions, type Question } from './questions';

const small = new Set(('a an the my your i im me we you it its is are was be do does did doing can could how what when why which who if to in on of for ' +
  'from with and or this that these there have has get got want need please help am will would should').split(' '));
// Everyday words for the same thing. The first one stands for all.
const alike = [
  ['password', 'passwords', 'passcode', 'pass', 'pwd', 'pw'],
  ['login', 'logins', 'account', 'accounts', 'signin'],
  ['delete', 'deleted', 'remove', 'removed', 'erase', 'erased'],
  ['forgot', 'forget', 'forgotten', 'remember'],
  ['lost', 'lose', 'losing', 'missing', 'stolen'],
  ['phone', 'phones', 'cellphone', 'mobile', 'device', 'android'],
  ['fill', 'fills', 'filling', 'filled', 'autofill'],
  ['picture', 'pictures', 'photo', 'photos', 'image', 'images', 'pic'],
  ['sound', 'sounds', 'noise', 'audio'],
  ['stop', 'off', 'disable'],
  ['wont', 'doesnt', 'didnt', 'isnt', 'cant', 'cannot', 'not', 'no'],
  ['see', 'show', 'view', 'reveal'],
  ['website', 'websites', 'site', 'browser', 'web'],
  ['fingerprint', 'finger', 'thumbprint', 'thumb', 'biometric'],
  ['backup', 'backups', 'backed'],
  ['find', 'search', 'look', 'where'],
];
const main = new Map(alike.flatMap(([first, ...rest]) => rest.map((word) => [word, first!] as const)));

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/back up/g, 'backup').replace(/wi-fi/g, 'wifi')
  .replace(/(log|sign) ?in\b/g, '$1in');
const wordsOf = (text: string) => plain(text).split(/[^a-z0-9]+/).filter(Boolean);
const terms = (text: string) => {
  const all = wordsOf(text);
  const telling = all.filter((word) => !small.has(word));
  return (telling.length ? telling : all).map((word) => main.get(word) ?? word);
};

// One slip of the thumb in a short word, two in a long one.
function near(a: string, b: string) {
  const allowed = Math.min(a.length, b.length) < 4 ? 0 : Math.min(a.length, b.length) < 8 ? 1 : 2;
  if (!allowed || Math.abs(a.length - b.length) > allowed) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i), above = row;
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Two letters swapped count once.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j]!, above[j - 2]! + 1);
    }
    above = row;
    row = next;
  }
  return row[b.length]! <= allowed;
}
function likeness(term: string, word: string) {
  if (term === word) return 1;
  if (term.length > 2 && (word.startsWith(term) || (word.length > 3 && term.startsWith(word)))) return 0.8;
  return near(term, word) ? 0.6 : 0;
}

const pages = questions.map((question: Question) => ({
  question,
  phrases: question.words.map((phrase) => terms(phrase).join(' ')),
  parts: [
    [3, terms(question.question)],
    [2.6, question.words.flatMap(terms)],
    [0.8, question.steps.flatMap(terms)],
    [0.8, terms(groups.find(({ id }) => id === question.group)!.title)],
  ] as [number, string[]][],
}));
const match = (term: string, { parts }: (typeof pages)[number]) =>
  parts.reduce((best, [weight, words]) => Math.max(best, weight * words.reduce((top, word) => Math.max(top, likeness(term, word)), 0)), 0);

/** Finds questions from everyday words, spelling slips included. The best one comes first. */
export function findQuestions(query: string): Question[] {
  const wanted = [...new Set(terms(query))];
  if (!wanted.length) return [];
  const asked = ` ${terms(query).join(' ')} `;
  const scores = pages.map(() => 0);
  let known = 0;
  for (const term of wanted) {
    const found = pages.map((page) => match(term, page));
    const hits = found.filter((score) => score > 1).length || found.filter(Boolean).length;
    if (!hits) continue;
    known++;
    // A word that fits only a few questions says more than one that fits them all.
    const telling = Math.log(1 + pages.length / hits);
    found.forEach((score, i) => { scores[i]! += score * telling; });
  }
  if (!known) return [];
  pages.forEach(({ phrases }, i) => {
    if (scores[i] && phrases.some((phrase) => phrase && asked.includes(` ${phrase} `))) scores[i]! += 4;
  });
  const top = Math.max(...scores);
  return pages.map(({ question }, i) => ({ question, score: scores[i]! })).filter(({ score }) => score > top * 0.42)
    .sort((a, b) => b.score - a.score).slice(0, 8).map(({ question }) => question);
}
