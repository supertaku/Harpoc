import { noUsername } from '../demo/same';
import { siteName, type Found, type Skipped } from './logins';

/** What people see before they paste. Made up, and the lessons use it too. */
export const example = [['Facebook', '0912 345 6789', 'Blue-Mango-7'], ['My bank', 'ana@example.com', 'Rainy-Jeep-52']] as const;
export const longestPaste = 200_000;
const longestName = 80, longestUser = 200, longestPassword = 4096;

// Phones add marks nobody can see when text is copied from chats and notes.
const unseen = '\\s\\u200b-\\u200f\\u2060\\ufeff';
const tidy = (line: string) => line.replace(new RegExp(`^[${unseen}]+|[${unseen}]+$`, 'g'), '');
// "Email / username:" as well as "Email:".
const word = '(?:user ?name|user(?: ?id)?|log ?in(?: ?(?:name|id))?|e-?mail(?: ?address)?|(?:phone|mobile|cell|contact|account|acct)(?: ?(?:number|no\\.?|name|id))?|number|id)';
const labels = [
  /^(?:app|site|website|name|title|for)\s*[:=]\s*/i,
  new RegExp(`^${word}(?:\\s*(?:/|,|or)\\s*${word})*\\s*[:=]\\s*`, 'i'),
  /^(?:password|passcode|pass|pw|pwd|pin)\s*[:=]\s*/i,
] as const;
// On its own, a word in front of the password has to look written on purpose. "pass:1234" may be the password itself.
const purpose = /^(?:password|passcode|pass|pw|pwd|pin)\s*[:=]\s+(?=\S)/i;
const bullet = /^(?:[-–—*•·◦▪●]|\d{1,3}[.)])\s+/;
const none = /^(?:[-–—]+|n\/?a|none|no user ?name)$/i;

// Three lines each, with or without an empty line between logins.
function groups(text: string) {
  const blocks: string[][] = [[]];
  for (const line of text.split(/\r\n|[\n\r\u2028\u2029]/).map(tidy)) {
    if (line) blocks.at(-1)!.push(line);
    else if (blocks.at(-1)!.length) blocks.push([]);
  }
  const filled = blocks.filter((block) => block.length);
  // An empty line after every line, as some apps add.
  const list = filled.length > 2 && filled.length % 3 === 0 && filled.every((block) => block.length === 1) ? [filled.flat()] : filled;
  return list.flatMap((block) => block.length > 3 && block.length % 3 === 0
    ? Array.from({ length: block.length / 3 }, (_, i) => block.slice(i * 3, i * 3 + 3)) : [block]);
}

/** Reads logins pasted from someone's notes: a name, a username and a password on three lines. Says which ones it couldn't read. */
export function readNotes(text: string, owner: (address: string) => string | null) {
  const found: Found[] = [], skipped: Skipped[] = [];
  let broken = false;
  for (const raw of groups(text)) {
    // A list has a mark on every line. One mark alone may belong to a password.
    const lines = raw.length >= 3 && raw.every((line) => bullet.test(line) || /^[-–—]$/.test(line)) && bullet.test(raw[0]!) ? raw.map((line) => line.replace(bullet, '')) : raw;
    const labelled = lines.length >= 3 && lines.slice(1, 3).every((line, i) => labels[i + 1]!.test(line));
    const label = labelled ? undefined : purpose.exec(lines[2] ?? '')?.[0];
    const [first = '', second = ''] = [lines[0]!.replace(bullet, ''), lines[1] ?? ''].map((line, i) => tidy(line.replace(labels[i]!, '')));
    const third = labelled ? tidy(lines[2]!.replace(labels[2], '')) : (lines[2] ?? '').slice(label?.length ?? 0);
    const name = first.slice(0, longestName);
    if (lines.length !== 3) {
      // Two lines are one short. Four or more could be two logins stuck together. Never repeat a line back
      // that could be a password: after a short group, the first line may well be one.
      const alone = lines.length === 1;
      skipped.push({ name: alone ? 'One line on its own' : broken ? 'Some lines' : name, why: lines.length < 3 ? 'threeLines' : 'unclear' });
      broken = lines.length < 3;
      continue;
    }
    broken = false;
    if (!first || !third || second.length > longestUser || third.length > longestPassword) {
      skipped.push({ name: name || 'One login', why: first && third ? 'tooLong' : 'threeLines' });
      continue;
    }
    const site = /^\S+\.\S{2,}$/.test(first) ? owner(first.replace(/^http:/i, 'https:').replace(/[?#].*$/s, '')) : null;
    found.push({ name: site ? siteName(site) : name, identity: !second || none.test(second) ? noUsername : second, password: third, memo: '',
      sites: site ? [site] : [], packages: [],
      ...(label ? { label: label.trim() } : {}) });
  }
  return { found, skipped, codes: 0 };
}
