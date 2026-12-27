import { flow, goes, grove, live, meadowFloor, patch, put, round, sit, spot, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { breathe, busy, call, clouds, enjoy, fish, humming, jump, pages, s, scroll, stroll, wave } from './acts';
import { at, claps, lasts, sees, until, walk } from './direct';
import { pick, times, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };

const gallop: Act = (random) => [s(4000 + random() * 2000), s(1500, { feeling: '🤠' }), s(3000 + random() * 2000)];
// Rowing is mostly going round in circles.
const row: Act = (random) => [
  ...times(3, (): Step[] => [s(900, { move: 'dig' }), s(900, { to: spot(166, 239), move: 'dig' }), s(900, { to: spot(176, 236), move: 'dig' })]), s(1500, { to: spot(172, 238), feeling: pick(random, ['😮‍💨', '💪', '🦆']) }), s(3000 + random() * 2000, { feeling: '😌' }),
];
const choose: Act = (random) => [s(2200 + random() * 1500), s(1300, { feeling: '🤔' }), ...['🍓', '🍫', '🍋'].map((feeling) => s(900, { feeling })), s(1500, { face: 'south', move: 'hops', feeling: '🍦', spark: true }), s(3400 + random() * 1500, { face: 'south', move: 'munch', feeling: '🍦' })];
const ice = trip(168, 134, () => [s(1700, { face: 'north', feeling: '🍨' }), s(1300, { face: 'north', move: 'hops', feeling: '🍦' })], enjoy('🍦'));
const ducks = trip(112, 262, () => [s(2600, { face: 'east', move: 'munch', feeling: '🍞' }), s(1500, { face: 'east', move: 'giggle', feeling: '🦆' })]);
const lawn = trip(78, 312, (random) => [s(1500, { move: 'stretch' }), ...stroll('🥏', [96, 306], [66, 318], [78, 312])(random)]);

// The wind takes the kite, the whole park runs after it with their eyes, and the only person in a boat catches it.
const kite = (): Scene => {
  const run: Point[] = [[98, 362], [70, 330], [92, 300], [100, 268]];
  const lost = 1200 + lasts(walk(run, 74)), caught = lost + 5200;
  return {
    name: 'kite',
    cast: {
      11: [s(1200, { feeling: '🪁' }), ...walk(run, 74), s(700, { face: 'east', move: 'startle', feeling: '😱' }), s(1700, { face: 'east', move: 'hops', feeling: '👋' }), s(2800, { face: 'east', move: 'shrink', feeling: '😭' }), s(2600, { face: 'east', move: 'hops', feeling: '🥳', spark: true }), ...walk([...run].reverse(), 48)],
      5: [s(lost, { move: 'dig' }), s(1500, { feeling: '👀' }), s(2200, { look: 'stand', move: 'stretch', feeling: '😮' }), s(1000, { look: 'stand', move: 'wobble', feeling: '😰' }), s(500, { look: 'stand', move: 'hop', feeling: '🪁', spark: true }), s(2200, { look: 'stand', move: 'hops', feeling: '🏆' }), s(1500, { move: 'giggle', feeling: '😅' })],
      6: sees(lost + 300, 'east', '👀', '😆', { look: 'read' }), 4: sees(lost + 900, 'north', '😮', '👏'), 7: sees(lost + 1300, 'north', '👀', '😂'), 8: sees(lost + 1500, 'north', '👀', '🤞'), 2: sees(lost + 2300, 'south', '😮', '🍦'), 3: sees(lost + 2700, 'south', '👀', '😮'), 9: claps(caught, 'east'), 10: claps(caught + 300, 'north'), 1: at(lost, [s(3000, { feeling: '🪁' })]),
    },
    things: [{ emoji: '🪁', at: [[1200, 98, 318], [1900, 76, 282], [lost - 700, 96, 240], [lost, 106, 216], [lost + 900, 132, 168], [lost + 1900, 190, 146], [lost + 2900, 206, 190], [lost + 3900, 150, 176], [lost + 4700, 172, 194], [caught, 176, 212], [caught + 2400, 176, 206]] }],
  };
};
// Five drops, then all of them. Three people fit under one parasol, and one doesn't mind at all.
const shower = (): Scene => {
  const over = 11_500;
  const shelter = (way: Point[], late: number, face: 'south' | 'west' | 'east' = 'south'): Step[] => [s(1500 + late, { feeling: late > 300 ? '💧' : undefined }), s(500, { move: 'startle', feeling: '🌧️' }), ...until(over - 2000 - late, walk(way, 92), { face, move: 'shiver', feeling: '😖' }), s(1900, { face, move: 'hops', feeling: '🌈' }), ...walk([...way].reverse(), 44)];
  const wet = (late: number, sign: string): Step[] => [...until(over + late, at(1700 + late, [s(500, { move: 'startle', feeling: '💧' }), s(2000, { move: 'shrink', feeling: sign })]), { move: 'shiver', feeling: '💦' }), s(2000, { move: 'hops', feeling: '🌈' })];
  return {
    name: 'shower', dim: [1200, over, 0.34],
    cast: {
      7: shelter([[150, 344], [132, 340], [112, 300], [58, 344]], 300), 8: shelter([[190, 342], [180, 356], [132, 340], [112, 300], [64, 324], [42, 344]], 500), 9: shelter([[60, 280], [44, 300], [8, 342]], 200, 'east'), 4: shelter([[118, 284], [96, 244], [84, 184], [118, 146], [130, 132]], 400),
      2: wet(300, '😣'), 3: wet(500, '📱'), 5: wet(100, '🙃'), 0: wet(600, '🤩'), 1: wet(700, '🤩'), 6: wet(200, '📰'), 11: wet(400, '😆'),
      10: [s(3000, { move: 'stretch', feeling: '🧘' }), s(over - 3000, { feeling: '😌' }), s(2600, { move: 'stretch', feeling: '🌈' })],
    },
    things: [
      ...Array.from({ length: 34 }, (_, i): Thing => { const ms = 1300 + i * 280 + (i % 3) * 90, x = (i * 67) % 210; return { emoji: '💧', at: [[ms, x + 10, 40 + ((i * 31) % 160)], [ms + 620, x, 150 + ((i * 31) % 160)]] }; }),
      { emoji: '☁️', at: [[800, -20, 74], [4000, 60, 70], [over, 90, 72], [over + 2600, 236, 66]] }, { emoji: '☁️', at: [[1200, 236, 92], [4600, 160, 88], [over, 140, 90], [over + 2600, -20, 80]] },
    ],
  };
};
// One dog, one sandwich, one very long picnic.
const sandwich = (): Scene => {
  const chase: Point[] = [[150, 344], [132, 340], [104, 300], [112, 262], [94, 226], [82, 184], [46, 188], [40, 240], [58, 280], [62, 322], [92, 334]];
  const from = 2600, dog = walk(chase, 62), there = from + lasts(dog);
  return {
    name: 'sandwich',
    cast: {
      7: [s(1500, { move: 'munch', food: 'meal' }), s(800, { face: 'south', feeling: '💬' }), s(700, { look: 'stand', move: 'startle', feeling: '😱' }), ...dog, s(1700, { face: 'west', move: 'nod', feeling: '😮‍💨' }), s(1500, { face: 'west', move: 'shrink', feeling: '🥺' }), s(2000, { face: 'west', move: 'giggle', feeling: 'love' }), ...walk([[92, 334], [132, 340], [150, 344]], 44)],
      8: [s(1500), s(1500, { move: 'startle', feeling: '🐕' }), s(there - 3000, { move: 'giggle', feeling: '😂' }), s(2200, { look: 'stand', move: 'hops', feeling: '👋' })],
      9: [s(1700, { feeling: '👂' }), s(900, { move: 'startle', feeling: '😳' }), s(4200, { move: 'hops', feeling: '🦴' }), s(there - 5200, { move: 'hops', feeling: '📣' }), s(1600, { move: 'nod', feeling: '🙇' })],
      4: sees(from + 1100, 'west', '👀', '😂'), 6: sees(from + 3600, 'east', '😮', '😂', { look: 'read' }), 5: sees(from + 1700, 'west', '👀', '😆'), 1: sees(from + 4600, 'south', '👀', '🤠'), 2: sees(from + 3900, 'south', '👀', '😂'), 10: sees(there - 1900, 'east', '😮', '😂'), 11: at(there - 1500, [s(1200, { face: 'west', feeling: '👀' }), s(2800, { face: 'north', move: 'giggle', feeling: '🐕' })]),
    },
    things: ['🐕', '🥪'].map((emoji, i): Thing => { let ms = 1500; return { emoji, at: [[ms, 170, 330 - i * 7], ...chase.map(([x, y], k): [number, number, number] => { ms = k ? ms + dog[k - 1]!.ms * 0.98 : from - 500; return [ms, x + (i ? 5 : 0), y - 6 - i * 8]; }), [there + (i ? 700 : 5200), 76, 326 - i * 8]] }; }),
  };
};

// A park around a rowing pond: the playground by the hedge, ice cream at the gate, and a hill for blankets.
export const park: Place = {
  ground: '#BEE48B', path: '#FFE0A6', callers: ['🎈', '🍦', '🧃', '💌'],
  floors: [meadowFloor],
  strips: [
    round('sand', 48, 146, 54, 30), flow('path', 12, [-10, 214], [40, 212], [92, 226]), flow('path', 13, [232, 140], [170, 142], [118, 146], [84, 184], [94, 226], [104, 262], [104, 300], [56, 330], [58, 390], [66, 480]), flow('path', 9, [104, 300], [140, 316], [232, 306]),
    patch('water', [118, 220], [134, 198], [168, 190], [200, 194], [226, 188], [226, 280], [196, 284], [164, 280], [142, 268], [122, 250]),
  ],
  pieces: [
    ...grove(['elm', 'pear', 'oakwide', 'elm', 'chestnut'], [34, 58]),
    // The gate
    put('ice', 168, 120), put('menu', 112, 126), put('lanternpost', 104, 132), put('sun', 210, 158),
    // The playground
    put('tubes', 62, 104), put('bucket', 50, 172), put('ball', 98, 158), put('hedgegreen', 10, 178), put('hedgegreen', 42, 182),
    // The pond
    put('benchlong', 28, 222), put('pads', 206, 206), put('pads', 190, 270), put('lilies', 148, 212), put('reed', 128, 206), put('reed', 206, 284), put('rock', 134, 266), put('citylight', 60, 206), put('petunia', 28, 238),
    // The hill
    put('oakwide', 22, 336), put('picnic', 170, 344), put('basket', 196, 312), put('towelpurple', 24, 374), put('daisies', 150, 372), put('blossom', 204, 372), put('gardenbird', 126, 376), put('pear', 206, 454), put('elm', 20, 446), put('elm', 150, 470), put('bush', 128, 440),
  ],
  life: [live('trampoline', 26, 160), live('pony', 78, 150), live('boat', 172, 246), live('butterflyblue', 90, 320), live('butterflyred', 60, 256), live('pigeon', 122, 298), live('frog', 152, 276)],
  seats: [
    sit(26, 138, { ...stand, move: 'bounce', toy: 'trampoline' }, [[26, 168]], jump, wave),
    goes(sit(78, 143, { look: 'seat', face: 'west', move: 'gallop', toy: 'pony' }, [[78, 164]], gallop, wave), ice),
    sit(146, 138, across, [[146, 144]], choose, call),
    goes(sit(190, 138, { look: 'phone', face: 'south' }, [[190, 144]], scroll, enjoy('🍦')), lawn, ducks),
    goes(sit(118, 284, { look: 'stand', face: 'east' }, [[106, 284]], busy('🦆', '🍞'), fish), ice),
    sit(172, 238, { look: 'seat', face: 'east', tuck: 6 }, [[172, 238]], row, humming),
    goes(sit(28, 215, { look: 'read', face: 'south', tuck: 7 }, [[28, 232], [50, 216]], pages, scroll, enjoy('🥪')), ducks, ice),
    goes(sit(150, 344, { look: 'sit', face: 'east' }, [[140, 332]], enjoy('🥪'), busy('🐜', '😂')), ducks, ice),
    goes(sit(190, 342, { look: 'sit', face: 'west' }, [[190, 316]], enjoy('🍉'), clouds), lawn, ice),
    goes(sit(60, 280, { look: 'stand', face: 'east' }, [[72, 296]], stroll('🐕', [76, 274], [52, 288]), wave, humming), ducks),
    sit(24, 362, { look: 'sit', face: 'east' }, [[40, 366]], breathe, busy('🧘', '🍃')),
    goes(sit(98, 362, stand, [[86, 356]], stroll('⚽', [116, 352], [82, 366]), wave), ice),
  ],
  ways: [
    [[-16, 214], [40, 214], [94, 226]], [[232, 142], [168, 142], [118, 146], [84, 184], [94, 226], [104, 262], [104, 300], [56, 330], [58, 390], [66, 480]], [[168, 134], [168, 142]], [[78, 164], [84, 184]], [[112, 262], [104, 262]], [[104, 300], [140, 316], [232, 306]], [[106, 284], [104, 284]], [[78, 312], [84, 312]], [[26, 168], [84, 184]], [[72, 296], [84, 312]], [[86, 356], [57, 356]],
  ],
  rhythm: { stay: [18, 46], pace: 42, up: 3, strangers: [4, 9] },
  passers: [
    // A runner, a stroll around the water, and somebody who came for the ice cream
    { way: [[-16, 214], [94, 226], [84, 184], [118, 146], [232, 142]], pace: 92 },
    { way: [[232, 306], [140, 316], [104, 300], [104, 262], [94, 226], [84, 184], [118, 146], [232, 142]], stops: { 3: () => [s(2400, { face: 'east', feeling: '🦆' })] }, pace: 36 },
    { way: [[66, 480], [56, 330], [104, 300], [104, 262], [94, 226], [84, 184], [118, 146], [130, 142]], stops: { 7: () => [s(1700, { face: 'north', feeling: '🍦' }), s(1500, { move: 'hops', feeling: '😋' })] }, pace: 44 },
    { way: [[66, 480], [56, 330], [104, 300], [232, 306]], pace: 96 },
  ],
  scenes: [kite, shower, sandwich],
};
