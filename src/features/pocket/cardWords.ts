import type { CardWords } from './cardArt';

/** Everything the card is told. Only a name, a date and three numbers. */
export type CardFacts = { name?: string; since: number; places: number; logins: number; notes: number };

const midnight = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
/** Whole days on the calendar, so the number goes up at midnight and a clock change can't shift it. */
export function daysSince(since: number, now: Date) {
  return Math.max(0, Math.round((midnight(now) - midnight(new Date(since))) / 86_400_000));
}

const many = (count: number, one: string) => (count === 1 ? one : one + 's');
export function cardWords({ name, since, places, logins, notes }: CardFacts, now: Date): CardWords {
  const days = daysSince(since, now);
  return {
    name,
    safe: days ? `Safe with Pip for ${days} ${many(days, 'day')}` : 'Safe with Pip since today',
    since: 'With Harpoc since ' + new Date(since).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }),
    counts: ([[places, 'Place'], [logins, 'Password'], [notes, 'Note']] as const).map(([count, one]) => ({ count, label: many(count, one) })),
  };
}

/** What a screen reader says. */
export const spoken = ({ name, safe, since, counts }: CardWords) =>
  [name ? `Harpoc ID for ${name}` : 'Harpoc ID', safe, counts.map(({ count, label }) => `${count} ${label.toLowerCase()}`).join(', '), since].join('. ') + '.';
