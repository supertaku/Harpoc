import { gate, flip, flow, goes, line, live, meadowFloor, patch, put, round, run, sit, trip, type Act, type Place, type Pose, type Scene } from './board';
import { busy, clouds, enjoy, fish, humming, nap, pages, s, stars, wave } from './acts';
import { at, drift, until, walk } from './direct';
import { pick, times, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };

// Everyone holds a marshmallow. Some toast it for too long.
const toast: Act = (random) => [
  s(3000 + random() * 2500), s(2600, { feeling: '🍡' }),
  ...(random() < 0.45 ? [s(900, { move: 'startle', feeling: '🔥' }), s(1300, { move: 'shiver', feeling: '😱' }), s(1300, { move: 'giggle', feeling: '😅' })] : [s(3000, { move: 'munch', feeling: '😋' })]),
  s(3400 + random() * 2500, { move: 'sway', feeling: 'music' }), s(1300, { feeling: pick(random, ['love', '🥰', '✨']) }),
];
const strum: Act = (random) => [s(3600 + random() * 1500, { move: 'sway', feeling: '🎸' }), s(2600, { move: 'sway', feeling: 'music' }), s(1300, { move: 'hop', feeling: pick(random, ['😌', '👏', '🌟']) }), s(2400)];
const chop: Act = (random) => [
  ...times(3, (): Step[] => [s(1500, { move: 'dig', feeling: '🪓' }), s(420, { move: 'hop', puff: true, spark: true, feeling: '🪵' })]), s(1400, { face: 'south', move: 'stretch', feeling: random() < 0.5 ? '😮‍💨' : '💪' }),
];
const stir: Act = (random) => [
  s(3200 + random() * 1500, { move: 'sway' }), s(1300, { move: 'munch', feeling: '🥄' }), s(1200, { feeling: pick(random, ['🧂', '🥕', '🧅']) }), s(3000, { move: 'sway', feeling: 'music' }), s(1200, { face: 'south', move: 'hops', feeling: '😋' }),
];
// The backpack weighs more than its owner.
const pack: Act = (random) => [
  s(1300, { feeling: '🎒' }), s(1500, { move: 'dig' }), s(900, { move: 'wobble', feeling: '😬' }), s(1900, { move: 'flop', feeling: '🎒', puff: true }), s(1300, { look: 'sit', face: 'east', feeling: pick(random, ['😵', '😅', '🙃']) }),
];
const wood = trip(56, 352, () => [s(1700, { face: 'west', move: 'dig' }), s(900, { carry: '🪵', feeling: '😣' })]);
const soup = trip(78, 306, () => [s(1700, { face: 'west', feeling: '👃' }), s(1500, { face: 'west', move: 'hops', feeling: '🍲' })], enjoy('🥗'));
const lake = trip(132, 336, () => [s(2600, { face: 'east', feeling: '🌊' }), s(1300, { face: 'east', move: 'sneeze', feeling: '🪨' }), s(1500, { feeling: '😆' })]);
const map = trip(142, 124, () => [s(2600, { face: 'north', feeling: '🗺️' }), s(1300, { move: 'shrink', feeling: '🤷' })]);

const fire: Point = [92, 232];
// The story everybody has heard before. It works every time.
const ghost = (): Scene => {
  const boo = 9800;
  const join = (way: Point[], late: number, face: 'west' | 'south'): Step[] => [...until(boo, [s(700 + late, { feeling: '👂' }), ...walk(way, 42), s(2000, { face, feeling: '😨' })], { face, move: 'shiver' }), s(520, { face, move: 'startle', feeling: '😱' }), s(2600, { face, move: 'giggle', feeling: '😂' }), ...walk([...way].reverse(), 42)];
  const hears = (late: number): Step[] => [...until(boo, at(1700 + late, [s(2200, { feeling: '😮' }), s(1700, { move: 'shiver', feeling: '😨' })]), { move: 'shiver', feeling: '😰' }), s(520, { move: 'startle', feeling: '😱' }), s(2600, { move: 'giggle', feeling: pick(Math.random, ['😂', '😅', '🙈']) })];
  return {
    name: 'ghost', dim: [900, boo + 3400, 0.64], glow: [[fire[0], fire[1] - 8, 66]],
    cast: {
      3: [s(1500, { look: 'stand', feeling: '🔦' }), s(2600, { feeling: '🌲' }), s(2400, { move: 'wobble', feeling: '🦉' }), s(boo - 6500, { move: 'shrink', feeling: '🤫' }), s(700, { look: 'stand', move: 'startle', feeling: '👻', spark: true }), s(2800, { look: 'stand', move: 'hops', feeling: '😆' })],
      4: hears(0), 5: hears(200), 6: hears(420), 1: join([[98, 124], [98, 142], [118, 172], [122, 190]], 0, 'south'), 11: join([[104, 350], [122, 340], [126, 296], [126, 270]], 300, 'west'), 0: join([[28, 144], [32, 158], [50, 184]], 200, 'south'),
      9: [s(3000), s(2600, { face: 'east', feeling: '👂' }), s(boo - 5600, { face: 'east', move: 'shiver' }), s(520, { face: 'east', move: 'startle', feeling: '🥄' }), s(2400, { feeling: '😤' })], 7: at(boo + 200, [s(500, { move: 'startle', feeling: '🐟' }), s(2200, { face: 'west', feeling: '😠' })]),
    },
    things: [{ emoji: '👻', at: [[boo - 200, 28, 208], [boo + 900, 60, 192], [boo + 2200, 40, 160], [boo + 3000, 20, 130]] }, { emoji: '🦇', at: [[4600, 226, 120], [6400, 120, 90], [8200, -14, 118]] }],
  };
};
// Don't move. It only wants the honey.
const bear = (): Scene => {
  const come: [number, number, number][] = [[2200, -16, 296], [4800, 14, 292], [6200, 34, 290], [9400, 34, 290], [10_200, 18, 288], [12_600, -18, 270]];
  const still = (late: number, after: string): Step[] => at(2800 + late, [s(500, { move: 'startle', feeling: '🐻' }), s(9300 - late, { look: 'stand', feeling: '🤐' }), s(1300, { move: 'shrink', feeling: '😮‍💨' }), s(1700, { move: 'giggle', feeling: after })]);
  const back: Point[] = [[24, 306], [34, 318], [70, 318], [80, 304]];
  return {
    name: 'bear',
    cast: {
      9: [s(2400, { move: 'sway', feeling: 'music' }), s(700, { face: 'west', feeling: '👋' }), s(900, { face: 'west', feeling: '😃' }), s(600, { face: 'west', move: 'startle', feeling: '🐻' }), ...walk(back, 56, { rush: true }), s(5200, { face: 'west', move: 'shiver', feeling: '😰' }), s(1500, { face: 'west', move: 'hops', feeling: '👋' }), ...walk([...back].reverse(), 44), s(1900, { move: 'shrink', feeling: '🍯' }), s(1500, { feeling: '🤷' })],
      3: still(200, '😅'), 4: still(120, '😂'), 5: still(260, '😅'), 6: still(300, '😂'), 0: still(420, '🙈'), 1: still(500, '😅'), 2: still(700, '😮‍💨'), 7: still(600, '🐟'), 8: still(900, '😶'),
      10: [s(3200, { move: 'dig', feeling: '🪓' }), s(500, { move: 'startle', feeling: '🐻' }), s(9000, { look: 'stand', face: 'east', feeling: '🌳' }), s(1700, { move: 'hops', feeling: '😮‍💨' })], 11: [s(12_800, { feeling: 'sleepy' }), s(1700, { move: 'stretch', feeling: '😃' }), s(1300, { feeling: '❓' })],
    },
    things: [{ emoji: '🐻', at: come }, { emoji: '🍯', at: [[9000, 38, 292], [10_200, 26, 286], [12_600, -10, 268]] }],
  };
};
// One guitar, one song everybody half knows, and then somebody points up.
const songs = (): Scene => {
  const look = 7600;
  const sings = (late: number, face?: 'north' | 'south' | 'east' | 'west'): Step[] => [s(900 + late, { feeling: '👂' }), s(look - 900 - late, { ...(face ? { face } : {}), move: 'sway', feeling: 'music' }), s(900, { look: 'stand', face: 'north', feeling: '👆' }), s(3600, { look: 'stand', face: 'north', feeling: pick(Math.random, ['🌠', '🙏', '😮']) }), s(1900, { move: 'nod', feeling: 'love' })];
  return {
    name: 'songs', dim: [1200, look + 5600, 0.56], glow: [[fire[0], fire[1] - 6, 58], [50, 296, 26]],
    cast: { 6: [s(1200, { feeling: '🎸' }), s(look - 1200, { move: 'sway', feeling: 'music' }), s(900, { feeling: '👀' }), s(3600, { look: 'stand', face: 'north', feeling: '🌠' }), s(1900, { move: 'hops', feeling: '👏' })], 3: sings(300), 4: sings(500), 5: sings(700), 0: sings(900), 1: sings(1100), 2: sings(1300), 7: sings(1500), 8: sings(1700), 9: sings(800), 10: sings(1200), 11: at(look, [s(4400, { feeling: '🌠' }), s(1900, { feeling: '🥰' })]) },
    things: [...drift(['🎵', '🎶'], [[92, 250], [104, 246], [84, 250], [100, 246], [90, 250]], 1800, 1100, 80), ...[[20, 40, 0], [90, 24, 700], [150, 44, 1300], [60, 60, 2100], [180, 30, 2700]].map(([x, y, ms]) => ({ emoji: '🌠', at: [[look + ms!, x! + 40, y! + 20], [look + ms! + 900, x!, y! + 74]] as [number, number, number][] }))],
  };
};

// A clearing between the waterfall and the lake: tents in a half circle, one fire in the middle, soup on the left and a
// jetty on the right.
export const camp: Place = {
  ground: '#91C997', path: '#F1D19E', callers: ['🍡', '✉️', '🪵', '🔦'],
  floors: [meadowFloor],
  strips: [
    ...gate(109), flow('path', 9, [104, 480], [116, 400], [126, 300], [122, 190], [100, 146], [40, 160]), flow('path', 9, [110, 160], [150, 134], [190, 142]), flow('path', 8, [124, 306], [60, 322], [40, 330]),
    round('clay', fire[0], fire[1] - 2, 58, 38), flow('water', 34, [200, 96], [200, 150], [204, 200], [206, 260]), patch('water', [180, 246], [226, 236], [226, 480], [176, 480], [164, 420], [150, 380], [150, 330], [158, 280]), run('wood', 15, [128, 340], [182, 340]),
  ],
  pieces: [
    put('copse', 26, 74), put('canopy', 116, 72), put('copse', 196, 62), ...line('pine', 92, [150, 172]), put('spruce', 176, 118), put('rock', 188, 118), put('granite', 216, 116),
    // Tents
    put('canvas', 34, 130), put('tent', 98, 114), put('tentbeige', 158, 170), put('backpack', 66, 134), put('campboard', 140, 118), put('lanternpost', 68, 118), put('bagpink', 6, 146),
    // The fire
    put('longlog', 92, 194), flip(put('log', 48, 244)), put('log', 138, 244), put('longlog', 92, 284), ...line('granite', 246, [76, 108]), put('pine', 10, 224), put('stumplet', 26, 208), put('marshmallows', 66, 216), put('marshmallow', 118, 218),
    // Soup and firewood
    put('table', 14, 326), put('barrel', 6, 304), put('woodpile', 40, 350), put('chopping', 46, 372), put('spruce', 6, 372), put('bagblue', 104, 360),
    // The lake
    put('reed', 156, 290), put('reed', 162, 392), put('pads', 200, 300), put('lilies', 208, 316), put('rock', 214, 274), put('catch', 146, 334), put('stump', 146, 278), ...line('pine', 438, [58, 88, 126]), ...line('spruce', 466, [72, 106]),
  ],
  life: [live('cascade', 200, 108), live('fire', fire[0], fire[1] + 8), live('stew', 50, 304), live('fishing', 198, 368), live('frog', 170, 298), live('crow', 72, 156), live('butterflyblue', 128, 164)],
  seats: [
    goes(sit(28, 144, stand, [[34, 158]], pack, wave, humming), map, soup),
    goes(sit(98, 124, { look: 'read', face: 'south' }, [[98, 144]], pages, enjoy('🥪'), busy('🗺️', '🧭')), lake, wood),
    goes(sit(168, 180, { look: 'sit', face: 'west' }, [[142, 180]], busy('🧦', '🪡'), clouds), map, lake),
    goes(sit(48, 236, { look: 'seat', face: 'east' }, [[52, 258], [76, 270]], toast, busy('👻', '🦉')), wood, soup),
    goes(sit(92, 188, { look: 'stand', face: 'south', tuck: 6 }, [[116, 190]], toast, humming), soup),
    goes(sit(138, 236, { look: 'seat', face: 'west' }, [[128, 252]], toast, stars), lake, soup),
    sit(92, 284, { look: 'stand', face: 'north' }, [[108, 288]], strum, toast),
    sit(176, 282, { look: 'sit', face: 'east' }, [[150, 296]], fish, humming),
    sit(170, 343, { look: 'sit', face: 'east' }, [[150, 340]], fish, nap),
    sit(24, 306, { look: 'stand', face: 'east' }, [[34, 318]], stir, enjoy('🥗')),
    sit(24, 366, { look: 'stand', face: 'east' }, [[52, 362]], chop, humming),
    sit(104, 350, { look: 'sleep', face: 'south' }, [[122, 348]], nap),
  ],
  ways: [
    [[34, 158], [66, 156], [98, 144], [110, 160], [122, 190], [128, 252], [126, 306], [116, 400], [104, 480]], [[110, 160], [142, 134], [190, 142]], [[142, 124], [142, 134]], [[122, 172], [142, 180]], [[76, 270], [108, 288], [126, 296]], [[126, 306], [60, 320], [34, 318]], [[78, 306], [78, 318]], [[60, 320], [56, 352], [52, 362]], [[126, 318], [132, 336], [150, 340]], [[126, 300], [150, 296]],
  ],
  rhythm: { stay: [26, 64], pace: 32, up: 2, strangers: [18, 34] },
  passers: [
    { way: [[104, 480], [116, 400], [126, 306], [128, 252], [122, 190], [110, 160], [142, 134], [232, 146]], stops: { 5: () => [s(1700, { feeling: '🗺️' }), s(1300, { move: 'hops', feeling: '👋' })] }, pace: 36 },
    { way: [[104, 480], [116, 400], [126, 306], [60, 320], [56, 330]], stops: { 4: () => [s(1700, { face: 'west', carry: '🪵' }), s(1500, { face: 'west', move: 'nod', feeling: '😮‍💨' })] }, pace: 32 },
  ],
  scenes: [ghost, bear, songs],
};
