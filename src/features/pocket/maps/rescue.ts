import { bend, lane, oval, road, slab } from '../strips';
import { dine, nap, pick, times, type Spot, type Step } from '../steps';
import { at, row, type Outdoor, type Piece } from './kit';
import { live, woods } from './woods';

// Rescue bay: the fire hall with an engine in its bay, a helipad beside it, a training yard and a garage below the road.

const ground = [
  road(8.6, [-4, 41.6], [104, 41.6]),
  slab('road', [19, 33], [43, 33], [43, 41], [19, 41]),
  oval('road', 76, 31.4, 18, 7.2),
  oval('road', 76, 31.4, 16.6, 6.6, 0.6),
  lane(9, [50, 18], [50, 92]),
  lane(8, [-2, 50], [102, 50]),
  bend('path', 4.4, [11.7, 36], [11, 38], [11.7, 39.4]),
  slab('sand', [59, 56.6], [94, 56.6], [94, 79.6], [59, 79.6]),
  slab('road', [5, 77], [46, 77], [46, 81.6], [5, 81.6]),
];

const pieces: Piece[] = [
  // Fire hall. The engine looks out of the first garage door.
  at('building.town.firehall', 24, 37), at('engine', 31.6, 43.2), at('hydrant', 5.4, 38.6), at('bucket', 17, 44.4), at('cone', 45.4, 36.6),
  // Helipad
  at('helicopter', 76, 32.2), at('helipad', 76, 38), at('helisign', 57.4, 38.4), ...row('citylight', 25.4, [59, 93]), ...row('conelet', 38, [64, 88]),
  // Road and avenue
  at('ambulance', 84, 43.4), ...row('citylight', 46.6, [42.6, 57.4]), at('signal', 56.6, 39.2), at('hydrant', 61, 45.4),
  ...row('hedgegreen', 46.6, [28, 33, 67, 72]), ...row('topiary', 46.8, [23.6, 76.6]),
  // First aid and a break
  at('stretcher', 17, 60.6), at('stretcher', 23, 60.6), at('helisign', 11.6, 60), at('furniture.indoor.table.beige', 36, 60.4), ...row('stool', 60, [30.9, 39.4]), at('rosepot', 36, 55.6), at('citylight', 43.4, 58),
  // Garage
  at('building.town.garage', 24, 79), at('boxes', 43.4, 78.6), at('citylight', 44.4, 70),
  // Training yard: cones, beams, a tunnel and a fire to put out
  ...row('conelet', 61, [66, 71, 76, 81]), ...row('conelet', 57.8, [60.4, 92.6]), ...row('conelet', 79.4, [60.4, 92.6]),
  ...row('beam', 66, [68, 72.9, 77.8]), at('tubes', 85, 71.4), at('hydrant', 65, 72.8), at('hose', 65.6, 78.6), at('barrel', 79.6, 78.4), at('goods', 85.4, 78.6), at('citylight', 57, 66),
];

const life: Piece[] = [
  live('enginebay', 24.1, 35.8), live('waterjet', 65, 71.6), live('flame', 79.6, 77.2), live('firefighter', 88.6, 63.4), live('pigeon', 47.6, 73), live('pigeon', 54, 60.6), live('crow', 14, 48),
];

const stand = (ms: number, more: Partial<Step> = {}): Step => ({ ms, look: 'stand', face: 'south', ...more });

const wash = (random: () => number): Step[] => [
  stand(1400, { face: 'east', feeling: '🧽' }), stand(2600, { face: 'east', move: 'sway', feeling: '🫧' }), stand(2200, { face: 'east', move: 'hops', feeling: '🫧' }),
  ...(random() < 0.5 ? [stand(460, { move: 'startle', feeling: '💦' }), stand(1500, { move: 'shiver', feeling: '🥶' })] : [stand(1900, { face: 'east', move: 'sway', feeling: 'music' })]),
  stand(1400, { feeling: '✨', spark: true, move: 'giggle' }),
];
// Waves the helicopter in, and nearly gets blown over.
const marshal = (random: () => number): Step[] => [
  stand(1300, { face: 'north', feeling: '🚁' }), ...times(3, (): Step[] => [stand(700, { face: 'north', move: 'left' }), stand(700, { face: 'north', move: 'right' })]),
  stand(1500, { face: 'north', move: 'wobble', feeling: '💨', puff: true }), stand(1300, { move: 'giggle', feeling: pick(random, ['😵', '👍', '😅']) }),
];
const spray = (random: () => number): Step[] => [
  stand(1300, { face: 'east', feeling: '🔥' }), stand(3600, { face: 'east', move: 'shiver', feeling: '💦' }), stand(700, { face: 'east', move: 'right' }),
  stand(3000 + random() * 1500, { face: 'east', move: 'shiver', feeling: '💦' }), stand(1500, { move: 'hops', feeling: pick(random, ['💪', '😎', '🎉']), spark: true }),
];
const weave = (random: () => number): Step[] => {
  const go = (x: number, y: number, face: Step['face']): Step => ({ ms: 620, look: 'walk', face, to: { x, y }, rush: true });
  return [
    stand(900, { face: 'east', feeling: '⏱️' }),
    ...[68.5, 73.5, 78.5, 83.4].map((x, i) => go(x, i % 2 ? 62.2 : 59.6, 'east')), ...[78.5, 73.5, 68.5, 63.4].map((x, i) => go(x, i % 2 ? 59.6 : 62.2, 'west')),
    random() < 0.5 ? stand(1500, { move: 'flop', feeling: '😮‍💨', puff: true }) : stand(1500, { move: 'hops', feeling: '🏅', spark: true }),
  ];
};
// Arms out, one foot at a time.
const balance = (random: () => number): Step[] => [
  { ms: 500, look: 'stand', face: 'east', to: { x: 67, y: 65.5 }, move: 'hop' },
  ...[70, 73, 76, 79].flatMap((x, i): Step[] => [{ ms: 1200, look: 'walk', face: 'east', to: { x, y: 65.5 } }, stand(i === 1 ? 1500 : 500, { face: 'east', move: 'wobble', feeling: i === 1 ? '😰' : undefined })]),
  { ms: 420, look: 'stand', face: 'east', to: { x: 81.4, y: 66.4 }, move: 'hop', puff: true }, stand(1300, { move: 'hops', feeling: pick(random, ['🤸', '🥳', '💪']), spark: true }),
];
const crawl = (random: () => number): Step[] => [
  { ms: 1200, look: 'sit', face: 'east', feeling: '🔦' }, { ms: 700, look: 'stand', face: 'north', move: 'shrink' }, { ms: 260, look: 'stand', face: 'north', tuck: 32 },
  { ms: 2600, look: 'stand', face: 'east', tuck: 32, to: { x: 89, y: 72 } }, { ms: 460, look: 'stand', face: 'south', move: 'startle', feeling: 'oh', puff: true },
  stand(1300, { move: 'giggle', feeling: pick(random, ['😆', '🕸️', '💪']) }),
];
// Somebody left the hydrant open. In and out of the water, until it gets too cold.
const splash = (random: () => number): Step[] => [
  stand(1300, { face: 'west', feeling: '😮' }), { ms: 520, look: 'walk', face: 'west', to: { x: 66.4, y: 73.6 }, rush: true }, stand(1760, { move: 'hops', feeling: '💦', spark: true }),
  { ms: 700, look: 'stand', spin: true, feeling: '🤩' }, { ms: 520, look: 'walk', face: 'east', to: { x: 69, y: 72.8 }, rush: true },
  stand(1500, { move: 'shiver', feeling: '🥶' }), stand(1300, { move: 'giggle', feeling: pick(random, ['😆', '🌈', '🐳']) }),
];
// The whole row trains together; one of them gives up early.
const drill = (tired: boolean) => (random: () => number): Step[] => [
  stand(700, { feeling: tired ? undefined : '📣' }), stand(2640, { move: 'hops' }), stand(1600, { move: 'stretch' }),
  tired ? { ms: 2640, look: 'sit', face: 'east', feeling: '🥵' } : stand(2640, { move: 'hops', feeling: '💪' }),
  stand(1800, { move: 'left' }), stand(1500, { move: 'giggle', feeling: pick(random, ['😮‍💨', '💧', '💪']) }),
];

const spots: Spot[] = [
  { id: 'engine wash', seats: [{ x: 19.2, y: 43.6, steps: wash }] },
  { id: 'helipad', seats: [{ x: 62, y: 37.4, steps: marshal }] },
  { id: 'coffee break', shared: true, quiet: true, seats: [{ x: 30.9, y: 59.7, steps: dine('east', 'coffee') }, { x: 39.4, y: 59.7, steps: dine('west', 'coffee') }] },
  { id: 'first aid', shared: true, quiet: true, seats: [{ x: 17, y: 60, steps: nap }, { x: 23, y: 60, steps: nap }] },
  { id: 'cones', seats: [{ x: 63.4, y: 60.6, steps: weave }] },
  { id: 'beam', seats: [{ x: 64.6, y: 66, steps: balance }] },
  { id: 'tunnel', seats: [{ x: 81.6, y: 72, steps: crawl }] },
  { id: 'fire drill', seats: [{ x: 70, y: 76.4, steps: spray }] },
  { id: 'hydrant', seats: [{ x: 69, y: 72.8, steps: splash }] },
  { id: 'exercise', shared: true, seats: [30, 35, 40].map((x, i) => ({ x, y: 53, steps: drill(i === 2) })) },
];

const border = () => woods(['elm', 'oakwide', 'pine', 'elm', 'spruce', 'oakwide', 'pine'], (x, y) => (y > 17 && y < 32) || (y > 30 && y < 46 && (x < 6 || y > 37)) || (y > 64 && y < 82 && x < 48));

export const rescue: Outdoor = { pieces, life, border, ground, spots };
