import type { Direction } from '../../contracts/world';
import type { Gesture } from './gestures';

// What a character's body can do. Feelings are a cell of the emotes sheet or one emoji, never words.
export type Look = 'stand' | 'walk' | 'sit' | 'seat' | 'sleep' | 'phone' | 'read';
export const feelings = { love: 0, what: 2, oh: 4, sleepy: 5, music: 6 } as const;
export type Feeling = keyof typeof feelings | (string & {});
export type Beat = {
  ms: number;
  look?: Look;
  move?: Gesture;
  spin?: boolean;
  face?: Direction | 'them' | 'away';
  // How far to step towards the other, as a share of the gap between them.
  near?: number;
  feeling?: Feeling;
  spark?: boolean;
};
export type Duet = { name: string; quiet?: boolean; a: Beat[]; b: Beat[] };

const wait = (ms: number, more: Partial<Beat> = {}): Beat => ({ ms, face: 'them', ...more });

// Both sides start together. Neither depends on who the characters are or what they hold.
export const duets: readonly Duet[] = [
  {
    name: 'a high five that misses first',
    a: [wait(700, { feeling: '✋' }), wait(420, { near: 0.4, move: 'hop' }), wait(700, { near: 0.62, move: 'wobble', face: 'away' }),
      wait(700, { near: 0.3, feeling: '😳' }), wait(420, { near: 0.38, move: 'hop', feeling: '✋' }), wait(900, { near: 0.36, spark: true, move: 'giggle', feeling: '😆' })],
    b: [wait(700, { feeling: '✋' }), wait(420, { near: 0.4, move: 'hop' }), wait(700, { near: 0.62, move: 'wobble', face: 'away' }),
      wait(700, { near: 0.3, feeling: 'what' }), wait(420, { near: 0.38, move: 'hop', feeling: '✋' }), wait(900, { near: 0.36, move: 'giggle', feeling: '😆' })],
  },
  {
    name: 'copycat',
    a: [wait(360, { move: 'hop' }), wait(700), wait(360, { spin: true }), wait(800), wait(660, { move: 'hops' }), wait(900, { feeling: 'what' }), wait(1300, { move: 'hops', feeling: '😂' })],
    b: [wait(360), wait(700, { move: 'hop' }), wait(360), wait(800, { spin: true }), wait(660), wait(900, { move: 'hops' }), wait(1300, { move: 'hops', feeling: '😂' })],
  },
  {
    name: 'stepping aside the same way',
    a: [wait(300, { near: 0.12 }), wait(620, { near: 0.12, move: 'left' }), wait(620, { near: 0.12, move: 'right' }), wait(620, { near: 0.12, move: 'left' }),
      wait(700, { near: 0.12, feeling: 'oh' }), wait(1100, { move: 'giggle', feeling: '😅' })],
    b: [wait(300, { near: 0.12 }), wait(620, { near: 0.12, move: 'left' }), wait(620, { near: 0.12, move: 'right' }), wait(620, { near: 0.12, move: 'left' }),
      wait(700, { near: 0.12, feeling: 'oh' }), wait(1100, { move: 'giggle', feeling: '😅' })],
  },
  {
    name: 'a hug',
    a: [wait(500, { feeling: '🥹' }), wait(420, { near: 0.36, move: 'hop' }), wait(1700, { near: 0.4, move: 'sway', feeling: 'love' }), wait(700, { spin: true }), wait(600, { feeling: '😊' })],
    b: [wait(500), wait(420, { near: 0.36, move: 'hop' }), wait(1700, { near: 0.4, move: 'sway', feeling: 'love' }), wait(700, { move: 'hops' }), wait(600, { feeling: '😊' })],
  },
  {
    name: 'a big sneeze',
    a: [wait(900, { move: 'shiver', feeling: '😣' }), wait(620, { move: 'sneeze', feeling: '🤧', spark: true }), wait(1100, { feeling: '😳', move: 'shrink' }), wait(900, { move: 'giggle', feeling: '😅' })],
    b: [wait(900, { feeling: 'what' }), wait(620, { move: 'startle', feeling: 'oh' }), wait(1100, { near: -0.18, face: 'them' }), wait(900, { move: 'giggle', feeling: '😂' })],
  },
  {
    name: 'asleep on their feet',
    a: [wait(1700, { move: 'nod', feeling: 'sleepy', face: 'south' }), wait(1000, { move: 'nod', feeling: 'sleepy', face: 'south' }), wait(560, { move: 'startle', feeling: 'oh' }), wait(1100, { feeling: '😳' })],
    b: [wait(1700, { feeling: 'what' }), wait(1000, { near: 0.34, move: 'shiver' }), wait(560, { near: 0.2 }), wait(1100, { move: 'giggle', feeling: '😂' })],
  },
  {
    name: 'a dance-off',
    a: [wait(1300, { spin: true, move: 'hops', feeling: 'music' }), wait(1500, { feeling: '😏' }), wait(1700, { move: 'sway', feeling: 'music' }), wait(700, { move: 'hop', feeling: '✨', spark: true })],
    b: [wait(1300, { feeling: '😮' }), wait(1500, { spin: true, move: 'sway', feeling: 'music' }), wait(1700, { move: 'sway', feeling: 'music' }), wait(700, { move: 'hop', feeling: '✨' })],
  },
  {
    name: 'rock, paper, scissors',
    a: [wait(1000, { near: 0.14, move: 'hops', feeling: '✊' }), wait(900, { near: 0.14, feeling: '✌️' }), wait(1500, { move: 'hops', feeling: '🎉' })],
    b: [wait(1000, { near: 0.14, move: 'hops', feeling: '✊' }), wait(900, { near: 0.14, feeling: '✋' }), wait(1500, { move: 'flop', feeling: '😵' })],
  },
  {
    name: 'boo!',
    a: [wait(900, { near: 0.22, feeling: '🤫' }), wait(620, { near: 0.42 }), wait(620, { near: 0.42, move: 'startle', feeling: '👻', spark: true }), wait(1300, { near: 0.2, move: 'giggle', feeling: '😂' })],
    b: [wait(900, { face: 'away', feeling: 'music' }), wait(620, { face: 'away', move: 'sway' }), wait(620, { near: -0.2, move: 'startle', feeling: '😱' }), wait(1300, { near: -0.1, feeling: '😤' })],
  },
  {
    name: 'waving at somebody else',
    a: [wait(900, { feeling: '👋', move: 'hops' }), wait(900, { feeling: '👋', face: 'away', move: 'hops' }), wait(900, { feeling: 'what' }), wait(900, { move: 'giggle', feeling: '😅' })],
    b: [wait(900, { feeling: 'love' }), wait(900, { feeling: '👋', move: 'hops' }), wait(900, { feeling: '😳', move: 'shrink', face: 'away' }), wait(900, { move: 'giggle', feeling: '🙈' })],
  },
  {
    name: 'sharing an ice cream',
    a: [wait(800, { feeling: '🍦', move: 'hop' }), wait(700, { near: 0.3, feeling: '🍦' }), wait(1500, { near: 0.36, move: 'munch', feeling: '😋' }), wait(1100, { near: 0.36, feeling: 'love' })],
    b: [wait(800, { feeling: '🥺' }), wait(700, { near: 0.3, move: 'hops' }), wait(1500, { near: 0.36, move: 'munch', feeling: '🍦' }), wait(1100, { near: 0.36, move: 'sway', feeling: '😋' })],
  },
  {
    name: 'one umbrella for two',
    a: [wait(900, { feeling: '☂️' }), wait(700, { near: 0.38, feeling: '☂️' }), wait(2200, { near: 0.4, move: 'sway', feeling: '☂️' }), wait(800, { move: 'giggle', feeling: '😊' })],
    b: [wait(900, { move: 'shiver', feeling: '🌧️' }), wait(700, { near: 0.38 }), wait(2200, { near: 0.4, move: 'sway', feeling: 'love' }), wait(800, { move: 'giggle', feeling: '😊' })],
  },
  {
    name: 'peekaboo',
    a: [wait(900, { near: 0.16, move: 'shrink', feeling: '🙈' }), wait(700, { near: 0.16, move: 'startle', feeling: '🐵' }), wait(900, { near: 0.16, move: 'shrink', feeling: '🙈' }), wait(700, { near: 0.16, move: 'startle', feeling: '🐵' }), wait(900, { move: 'giggle', feeling: '😆' })],
    b: [wait(900, { feeling: 'what' }), wait(700, { move: 'hop', feeling: '😂' }), wait(900, { feeling: '👀' }), wait(700, { move: 'hop', feeling: '😂' }), wait(900, { move: 'giggle', feeling: '😆' })],
  },
  {
    name: 'a little conga line',
    a: [wait(700, { feeling: 'music' }), wait(420, { near: 0.3, move: 'hop', face: 'west' }), wait(3000, { near: 0.3, move: 'hops', face: 'west', feeling: 'music' }), wait(800, { spin: true, feeling: '🎉' })],
    b: [wait(700, { feeling: '😮' }), wait(420, { near: 0.32, move: 'hop', face: 'west' }), wait(3000, { near: 0.32, move: 'hops', face: 'west', feeling: 'music' }), wait(800, { spin: true, feeling: '🎉' })],
  },
  {
    name: 'a yawn that spreads',
    quiet: true,
    a: [wait(1200, { move: 'stretch', feeling: '🥱' }), wait(1300), wait(2600, { look: 'sit', feeling: 'sleepy' })],
    b: [wait(1200), wait(1300, { move: 'stretch', feeling: '🥱' }), wait(2600, { look: 'sit', feeling: 'sleepy' })],
  },
  {
    name: 'sitting together',
    quiet: true,
    a: [wait(600), wait(3400, { look: 'sit', near: 0.24 }), wait(1500, { look: 'sit', near: 0.24, feeling: 'love' })],
    b: [wait(600), wait(3400, { look: 'sit', near: 0.24 }), wait(1500, { look: 'sit', near: 0.24, feeling: 'love' })],
  },
];

export const duetLength = (duet: Duet) =>
  Math.max(...[duet.a, duet.b].map((beats) => beats.reduce((sum, { ms }) => sum + ms, 0)));

/** The next moment to play. It never repeats the last one, and Quiet Hours keeps only the calm ones. */
export function nextDuet(last: number, quiet: boolean, random = Math.random) {
  const choices = duets.map((_, i) => i).filter((i) => i !== last && (!quiet || duets[i]!.quiet));
  return choices[Math.floor(random() * choices.length)]!;
}
