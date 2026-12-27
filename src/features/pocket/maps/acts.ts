import { pick, times, type Step } from '../steps';
import { spot, type Act } from './board';

// Little scenes people play at their spots. A step without a pose keeps the one of the spot, so the same scene
// works behind a desk, on a sofa or on the grass. Pictures only: nobody here ever says anything about a login.
type Loose = Omit<Step, 'ms'>;
export const s = (ms: number, step: Loose = {}): Step => ({ ms, ...step });
const long = (random: () => number, step: Loose = {}, ms = 3400): Step => ({ ms: ms + random() * 2600, ...step });

/** Busy with something, then a feeling, then on with it. */
export const busy = (...feelings: string[]): Act => (random) => [
  long(random, { move: 'munch' }), s(1300, { move: 'giggle', feeling: pick(random, feelings) }), long(random, { move: 'munch' }, 2600),
];
// Treats we have a picture of go to the mouth bite by bite. The others float over the head.
const plates: Record<string, string> = { '☕': 'coffee', '🍩': 'donuts', '🥗': 'salad', '🍎': 'fruit', '🍉': 'fruit', '🥞': 'meal', '🥪': 'meal' };
/** Something good to eat or drink. */
export const enjoy = (treat: string): Act => (random) => {
  const bite: Loose = plates[treat] ? { move: 'munch', food: plates[treat] } : { move: 'munch', feeling: treat };
  return [
    s(1200, { feeling: '😋' }), long(random, bite, 4800), s(1200, { move: 'giggle', feeling: pick(random, ['😌', 'love', '🤤']) }), long(random, bite, 4800),
  ];
};
export const dreamUp = (idea: string): Act => (random) => [
  long(random, { feeling: '🤔' }, 2200), s(620, { move: 'startle', feeling: '💡' }), long(random, { move: 'munch' }), s(1500, { move: 'hops', feeling: idea, spark: true }),
];

// At a desk
export const inbox: Act = (random) => [
  s(700, { move: 'startle', feeling: '📬' }), s(1200, { feeling: '😮' }), long(random, { move: 'munch' }), s(1200, { move: 'stretch', feeling: '😌' }),
];
export const deadline: Act = (random) => [
  s(900, { move: 'startle', feeling: '⏰' }), long(random, { move: 'shiver', feeling: '😰' }, 1800), long(random, { move: 'giggle' }, 3200),
  s(1700, { look: 'stand', move: 'hops', feeling: '🎉', spark: true }), s(1300, { move: 'stretch', feeling: '😌' }),
];
export const muted: Act = (random) => [
  s(1200, { move: 'hops', feeling: '👋' }), long(random, { move: 'munch', feeling: '💬' }, 2200), s(1300, { feeling: '🔇' }),
  s(1100, { move: 'shrink', feeling: '😳' }), long(random, { move: 'munch', feeling: '💬' }, 2200), s(1100, { feeling: '👋' }),
];
export const nodOff: Act = (random) => [
  s(1500, { feeling: '🥱' }), long(random, { move: 'nod', feeling: 'sleepy' }, 3400), s(520, { move: 'startle', feeling: 'oh' }), s(1300, { move: 'giggle', feeling: '😅' }),
];
// Round and round on the chair until the room spins too.
export const whirl: Act = (random) => [
  s(900, { feeling: '😏' }), { ms: 3200 + random() * 1200, look: 'stand', spin: true, feeling: '🤩' }, s(1700, { move: 'wobble', feeling: '😵‍💫' }), s(1200, { move: 'giggle', feeling: '😅' }),
];
export const paperPlane: Act = (random) => [
  long(random, { move: 'munch', feeling: '📄' }, 1800), s(620, { move: 'sneeze', feeling: '✈️' }), s(1000, { feeling: '👀' }), s(1300, { move: 'giggle', feeling: pick(random, ['😆', '🤫', '😇']) }),
];
export const numbers: Act = (random) => [
  long(random, { move: 'munch', feeling: '📈' }, 2400), s(1200, { move: 'hops', feeling: '🤑' }), long(random, { feeling: '📉' }, 1400), s(1200, { move: 'shrink', feeling: '😳' }), long(random, { move: 'munch' }, 2400),
];
export const fixing: Act = (random) => [
  long(random, { feeling: '🤔' }, 1800), s(620, { move: 'startle', feeling: '⚡' }), long(random, { move: 'dig', feeling: '🔧' }), s(1400, { move: 'hop', feeling: '👍', spark: true }),
];
export const present: Act = (random) => [
  long(random, { feeling: '📊' }, 2200), s(1600, { face: 'east', move: 'hops' }), long(random, { move: 'sway' }, 2400), s(1200, { move: 'shrink', feeling: '😳' }),
  s(2200, { move: 'hops', feeling: pick(random, ['🎉', '🚀', '💡']), spark: true }),
];
// The coffee machine never works the first time.
export const brew: Act = (random) => [
  s(1500, { feeling: '🥱' }), ...times(1 + Math.floor(random() * 2), () => [s(1300, { move: 'shiver', feeling: '☕' }), s(700, { move: 'startle', feeling: '💥' })]),
  s(1100, { feeling: '😤' }), long(random, { move: 'munch' }, 1800), long(random, { move: 'sway', feeling: '☕' }, 2400),
];

// Anywhere
export const scroll: Act = (random) => [
  long(random, { look: 'phone', face: 'south' }), s(1300, { look: 'phone', face: 'south', move: 'giggle', feeling: pick(random, ['😂', '😮', 'love']) }), long(random, { look: 'phone', face: 'south' }),
];
export const pages: Act = (random) => [
  long(random, { look: 'read', face: 'south' }), s(1200, { look: 'read', face: 'south', feeling: pick(random, ['😮', '🥹', '🤓']) }), long(random, { look: 'read', face: 'south' }),
];
export const call: Act = (random) => [
  s(700, { look: 'phone', face: 'south', move: 'startle', feeling: '📞' }), long(random, { look: 'phone', face: 'south', move: 'munch' }), s(1400, { look: 'phone', face: 'south', move: 'giggle', feeling: pick(random, ['🙄', '😂', '😴']) }), long(random, { look: 'phone', face: 'south' }, 2200),
];
// Three tries, and the last one is always blurry.
export const selfie: Act = (random) => [
  s(1200, { look: 'phone', face: 'south', feeling: '🤳' }), s(600, { move: 'hop', feeling: '📸', spark: true }), s(1200, { look: 'phone', face: 'south', feeling: '😬' }),
  s(1100, { spin: true, feeling: '😎' }), s(600, { move: 'hop', feeling: '📸', spark: true }), long(random, { look: 'phone', face: 'south', move: 'giggle', feeling: pick(random, ['😍', '🙈', '🔥']) }, 1500),
];
export const humming: Act = (random) => [
  long(random, { move: 'sway', feeling: 'music' }), s(1100, { spin: true, feeling: 'music' }), long(random, { move: 'sway', feeling: 'music' }, 2200), s(1000, { move: 'hop', feeling: '😌' }),
];
export const wave: Act = (random) => [long(random, {}, 1800), s(1500, { move: 'hops', feeling: '👋' }), long(random, { move: 'sway' }, 1800), s(1100, { move: 'giggle', feeling: '😊' })];
export const lookAround: Act = (random) => [
  long(random, {}, 1400), s(1100, { face: 'west' }), s(1100, { face: 'east' }), s(1200, { feeling: pick(random, ['👀', '🤔', '😮']) }), long(random, {}, 1600),
];
export const nap: Act = (random) => [
  s(900, { feeling: '🥱' }), { ms: 8000 + random() * 7000, feeling: 'sleepy' }, s(700, { feeling: '😊' }),
];

// Out of doors
export const sniff: Act = (random) => [
  s(2400 + random() * 1500, { move: 'munch', feeling: pick(random, ['🌼', '🌷', '🌸']) }), s(1000, { move: 'shiver', feeling: '😣' }), s(620, { move: 'sneeze', feeling: '🤧', puff: true }), s(1300, { move: 'shrink', feeling: '😳' }),
];
// On their back in the grass, looking for shapes.
export const clouds: Act = (random) => [
  s(5600 + random() * 3000, { look: 'stand', move: 'flop', feeling: '☁️' }), s(3400, { look: 'stand', move: 'flop', feeling: pick(random, ['🐑', '🐘', '🐢', '🦆']) }), s(1300, { move: 'stretch', feeling: '😌' }),
];
// A long wait, a big tug, and usually something nobody wanted.
export const fish: Act = (random) => {
  const boot = random() < 0.6;
  return [
    s(4600 + random() * 3000, { feeling: '🎣' }), s(1500, { move: 'nod', feeling: 'sleepy' }), s(460, { move: 'startle', feeling: 'oh' }), s(2100, { look: 'stand', move: 'wobble', feeling: '🎣' }),
    s(1500, { look: 'stand', move: 'hop', feeling: boot ? '🥾' : pick(random, ['🐟', '🐠', '🐙']), spark: true }),
    boot ? s(1500, { look: 'stand', face: 'south', move: 'shrink', feeling: '😑' }) : s(1500, { look: 'stand', face: 'south', move: 'hops', feeling: '🤩' }),
  ];
};
export const wish: Act = (random) => [
  s(1800 + random() * 900, { move: 'nod', feeling: '🙏' }), s(620, { move: 'sneeze', feeling: '🪙' }), s(1200, { feeling: '💦' }), s(1500, { move: 'hops', feeling: pick(random, ['✨', '🌈', '🍀']), spark: true }),
];
export const sell = (goods: string): Act => (random) => [
  s(2600, { move: 'giggle', feeling: goods }), s(2600 + random() * 2000),
  ...(random() < 0.5 ? [s(3600, { move: 'nod', feeling: 'sleepy' }), s(700, { move: 'startle', feeling: 'oh' })] : [s(2400, { move: 'munch', feeling: '😋' })]),
  s(2200, { move: 'hops', feeling: pick(random, ['👋', '🪙', '😊']) }),
];
export const jump: Act = (random) => [
  s(3440, { move: 'bounce' }), s(1720, { spin: true, move: 'bounce', feeling: '🤩' }), ...(random() < 0.4 ? [s(1500, { move: 'flop', feeling: '😵' })] : []), s(2580, { move: 'bounce' }),
];
export const dig = (...finds: string[]): Act => (random) => [
  s(2600 + random() * 1500, { move: 'dig' }), s(1800, { move: 'wobble', feeling: '😣' }), s(900, { move: 'flop', feeling: '😵', puff: true }), s(1500, { look: 'stand', face: 'south', move: 'hops', feeling: pick(random, finds), spark: true }),
];
export const juggle: Act = (random) => [
  ...['🍎', '🍊', '🍐', '🍎', '🍊', '🍐'].map((feeling) => s(660, { move: 'hops', feeling })),
  ...(random() < 0.6 ? [s(460, { move: 'startle', feeling: '🍉' }), s(1700, { move: 'flop', feeling: '😵' })] : [s(1400, { spin: true, move: 'hops', feeling: '🤩' })]), s(1200, { move: 'giggle', feeling: '😅' }),
];
/** Back and forth between home and other points, all in picture pixels. */
export const stroll = (feeling: string, ...points: [number, number][]): Act => (random) => [
  ...points.flatMap(([x, y], i): Step[] => [s(1300, { look: 'walk', to: spot(x, y), feeling: i ? undefined : feeling }), s(700 + random() * 900, { look: 'stand', face: 'south', move: i % 2 ? 'hop' : 'sway', feeling })]),
];
export const workout: Act = (random) => [
  s(700, { feeling: '📣' }), s(2640, { move: 'hops' }), s(1600, { move: 'stretch' }), s(2640, { move: 'hops', feeling: '💪' }), s(1800, { move: 'left' }), s(1500, { move: 'giggle', feeling: pick(random, ['😮‍💨', '💧', '🥵']) }),
];
export const breathe: Act = (random) => [s(3000, { move: 'stretch', feeling: '🧘' }), s(2600, { feeling: '😌' }), s(2400, { move: 'stretch' }), s(2600 + random() * 2000, { feeling: '🍃' })];
export const peekaboo: Act = (random) => [
  s(1500, { face: 'north', feeling: '🤫' }), s(1700, { face: 'north', move: 'shrink' }), s(460, { move: 'startle', feeling: '👻', spark: true }), s(1500, { move: 'hops', feeling: '😆' }),
  s(1600, { face: 'north', move: 'shrink', feeling: '🙈' }), s(1500, { move: 'hops', feeling: pick(random, ['🐵', '😜', '🥳']), spark: true }),
];
// Looking up, until a star falls.
export const stars: Act = (random) => [
  s(3600 + random() * 2500), s(1700, { feeling: pick(random, ['🌙', '⭐', '🪐']) }), s(3200 + random() * 2500), s(1500, { feeling: '🌠', spark: true }), s(2600, { feeling: pick(random, ['love', '🙏', '😌']) }),
];
export const dance = (first: number): Act => (random) => [
  ...times(3, (i) => [s(1720 + random() * 500, { face: (['west', 'south', 'east'] as const)[(first + i) % 3], move: 'hops', feeling: i ? undefined : 'music' }), s(1320, { spin: true, move: 'sway' })]),
  ...(random() < 0.35 ? [s(1500, { move: 'flop', feeling: '😵' }), s(900, { move: 'hop', feeling: '😅', puff: true })] : [s(1500, { move: 'hop', feeling: pick(random, ['🕺', '💃', '✨']), spark: true })]),
];
