import { gate, building, floor, goes, inside, line, live, patch, put, round, run, sit, spot, stoneFloor, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, call, enjoy, fixing, humming, lookAround, nap, s, selfie, wave, workout } from './acts';
import { at, lasts, sees, until, walk } from './direct';
import { pick, times, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };

const wash: Act = (random) => [
  s(1400, { feeling: '🧽' }), s(2600, { move: 'sway', feeling: '🫧' }), s(2200, { move: 'hops', feeling: '🫧' }),
  ...(random() < 0.5 ? [s(460, { move: 'startle', feeling: '💦' }), s(1500, { move: 'shiver', feeling: '🥶' })] : [s(1900, { move: 'sway', feeling: 'music' })]), s(1400, { feeling: '✨', spark: true, move: 'giggle' }),
];
// Waves the helicopter in, and nearly gets blown over.
const marshal: Act = (random) => [
  s(1300, { feeling: '🚁' }), ...times(3, (): Step[] => [s(700, { move: 'left' }), s(700, { move: 'right' })]), s(1500, { move: 'wobble', feeling: '💨', puff: true }), s(1300, { move: 'giggle', feeling: pick(random, ['😵', '👍', '😅']) }),
];
const spray: Act = (random) => [
  s(1300, { face: 'east', feeling: '🔥' }), s(3600, { face: 'east', move: 'shiver', feeling: '💦' }), s(700, { face: 'east', move: 'right' }), s(3000 + random() * 1500, { face: 'east', move: 'shiver', feeling: '💦' }), s(1500, { move: 'hops', feeling: pick(random, ['💪', '😎', '🎉']), spark: true }),
];
// Arms out, one foot at a time.
const balance: Act = (random) => [
  s(420, { face: 'east', to: spot(46, 355), move: 'hop' }), ...[56, 68, 80, 92].flatMap((x, i): Step[] => [s(1100, { look: 'walk', to: spot(x, 355) }), s(i === 1 ? 1500 : 500, { face: 'east', move: 'wobble', feeling: i === 1 ? '😰' : undefined })]),
  s(420, { to: spot(104, 364), move: 'hop', puff: true }), s(1300, { move: 'hops', feeling: pick(random, ['🤸', '🥳', '💪']), spark: true }), s(1900, { look: 'walk', to: spot(66, 368) }), s(1300, { look: 'walk', to: spot(30, 362) }), s(900, { move: 'stretch' }),
];
const alarm: Act = (random) => [s(3000 + random() * 2000, { move: 'nod', feeling: 'sleepy' }), s(520, { move: 'startle', feeling: '🚨' }), s(1700, { look: 'stand', move: 'hops', feeling: '😱' }), s(1400, { feeling: '🐱' }), s(1300, { move: 'giggle', feeling: '😅' })];
const bandage: Act = (random) => [s(2600, { face: 'west', move: 'munch', feeling: '🩹' }), s(1300, { face: 'west', feeling: '🤔' }), s(2600 + random() * 1500, { face: 'west', move: 'dig', feeling: pick(random, ['🩺', '🧻', '🌡️']) }), s(1500, { face: 'west', move: 'hops', feeling: '👍' })];
const coffee = trip(156, 236, () => [s(1700, { face: 'north', feeling: '☕' }), s(1300, { face: 'north', move: 'hops', feeling: '🍩' })], enjoy('☕'));
const visit = trip(46, 236, () => [s(1700, { face: 'north', feeling: '💐' }), s(1700, { face: 'north', move: 'giggle', feeling: '😊' })]);
const drill = trip(48, 312, () => [s(1500, { face: 'east', feeling: '🪣' }), s(700, { face: 'east', move: 'sneeze', feeling: '💦' }), s(1500, { face: 'east', move: 'hops', feeling: '💪' })]);

// Six seconds from the bell to the fire. The fire is one slice of toast.
const callOut = (): Scene => {
  const bell = 1400, lines: Record<number, Point[]> = { 0: [[30, 118], [30, 126], [88, 130], [96, 186], [108, 212]], 1: [[74, 122], [74, 126], [104, 130], [118, 186], [132, 240]], 2: [[158, 122], [158, 126], [152, 134], [152, 186], [160, 240]] };
  const soak = bell + 5200;
  const crew = (seat: number, face: 'east' | 'north'): Step[] => { const way = lines[seat]!; return [...until(soak, [s(bell, { move: 'nod', feeling: 'sleepy' }), s(520, { move: 'startle', feeling: '🚨' }), ...walk(way, 72, { rush: false }), s(500, { look: 'stand', face, feeling: '🔥' })], { look: 'stand', face, move: 'shiver', feeling: '🪣' }), s(2900, { look: 'stand', face, move: 'shiver', feeling: '💦' }), s(1500, { look: 'stand', face, feeling: '🍞' }), s(1900, { look: 'stand', face, move: 'giggle', feeling: '😂' }), ...walk([...way].reverse(), 46)]; };
  return {
    name: 'call-out', dim: [bell, soak, 0.22],
    cast: {
      0: crew(0, 'east'), 1: crew(1, 'north'), 2: crew(2, 'north'),
      3: [s(bell - 500, { look: 'phone' }), s(600, { move: 'startle', feeling: '🚨' }), s(3600, { move: 'hops', feeling: '📣' }), s(3600, { feeling: '👀' }), s(2200, { move: 'shrink', feeling: '🤦' })],
      6: [s(bell, { move: 'munch' }), s(700, { move: 'startle', feeling: '🔥' }), s(soak - bell - 700, { look: 'stand', face: 'east', move: 'hops', feeling: '😱' }), s(2900, { look: 'stand', move: 'shiver', feeling: '💦' }), s(1500, { move: 'shrink', feeling: '😳' }), s(1900, { move: 'giggle', feeling: '😅' })],
      7: [s(bell, { move: 'munch' }), s(700, { move: 'startle', feeling: '😮' }), s(soak - bell - 700, { look: 'stand', face: 'west', move: 'hops', feeling: '👋' }), s(2900, { look: 'stand', move: 'shiver', feeling: '😖' }), s(1500, { feeling: '😑' }), s(1900, { move: 'munch', feeling: '🍩' })],
      4: at(bell, [s(500, { move: 'startle', feeling: '😨' }), s(4600, { feeling: '👀' }), s(3200, { move: 'giggle', feeling: '😂' })]), 5: sees(bell + 300, 'east', '🚨', '😂'), 8: at(bell + 200, [s(5000, { face: 'north', move: 'hops', feeling: '😤' }), s(3000, { move: 'giggle', feeling: '😆' })]), 10: sees(bell + 900, 'north', '👀', '😆'), 9: sees(bell + 700, 'north', '🚨', '😅'), 11: at(bell, [s(2400, { move: 'startle', feeling: '🚁' }), s(3600, { move: 'hops', feeling: '👉' }), s(1900, { feeling: '🤷' })]),
    },
    things: [
      ...[0, 1, 2, 3].map((i): Thing => ({ emoji: '🚨', at: [[bell + i * 1250, 108, 60], [bell + 600 + i * 1250, 108, 52], [bell + 1100 + i * 1250, 108, 60]] })), ...[0, 1, 2, 3, 4].map((i): Thing => ({ emoji: '💨', at: [[600 + i * 900, 152, 190], [1700 + i * 900, 148 + (i % 2) * 14, 166], [2600 + i * 900, 154, 140]] })),
      { emoji: '🔥', at: [[bell, 156, 196], [soak + 900, 156, 196]] }, ...Array.from({ length: 9 }, (_, i): Thing => { const from = [[118, 200], [128, 220], [142, 226]][i % 3]!; return { emoji: '💧', at: [[soak + i * 280, from[0]!, from[1]!], [soak + 340 + i * 280, (from[0]! + 156) / 2, 176], [soak + 680 + i * 280, 156, 196]] }; }), { emoji: '🍞', at: [[soak + 2700, 156, 196], [soak + 3400, 156, 178], [soak + 6200, 156, 178]] },
    ],
  };
};
// The cat went up by itself. It comes down by itself too, which can't be said for everybody.
const catInTree = (): Scene => {
  const way: Point[] = [[66, 214], [66, 236], [112, 238], [120, 300], [112, 332]], up = 1900 + lasts(walk(way, 60)) + 900, stuck = up + 3000, save = stuck + 5200;
  const helpers = (steps: Point[], late: number, sign: string): Step[] => [...until(save, at(stuck + late, [s(600, { move: 'startle', feeling: '😮' }), ...walk(steps, 66), s(900, { look: 'stand', face: 'north', feeling: sign })]), { look: 'stand', face: 'north', move: 'hops', feeling: sign }), s(2400, { look: 'stand', move: 'hops', feeling: '👏' }), ...walk([...steps].reverse(), 48)];
  return {
    name: 'cat in the tree',
    cast: {
      5: [s(1000, { feeling: '👂' }), s(900, { face: 'south', feeling: '🐈' }), ...walk(way, 60, { carry: '🪜' }), s(900, { look: 'stand', face: 'north', feeling: '🪜' }), s(1500, { look: 'walk', face: 'north', to: spot(108, 300) }), s(700, { look: 'stand', face: 'north', to: spot(106, 288), feeling: '👋' }), s(800, { look: 'stand', face: 'south', to: spot(106, 288), move: 'startle', feeling: '❓' }), s(save - stuck, { look: 'stand', face: 'south', to: spot(106, 288), move: 'shiver', feeling: '😰' }), s(700, { look: 'stand', face: 'south', to: spot(110, 336), move: 'hop', puff: true }), s(1700, { look: 'stand', move: 'shrink', feeling: '😳' }), ...walk([[110, 336], [120, 300], [112, 238], [66, 236], [66, 214]], 50)],
      10: [s(1200, { face: 'west', feeling: '🐈' }), s(up - 1200, { face: 'west', move: 'hops', feeling: '👆' }), s(1300, { face: 'west', feeling: '🤞' }), s(1700, { face: 'west', move: 'startle', feeling: '😮' }), s(save - up - 3000, { face: 'west', move: 'giggle', feeling: '😂' }), s(2400, { face: 'west', move: 'hops', feeling: '👏' })],
      9: helpers([[30, 362], [66, 366], [92, 350]], 300, '🛏️'), 8: helpers([[32, 296], [28, 318], [66, 330], [80, 330]], 100, '👐'), 6: sees(up + 1400, 'south', '👀', '😂', { look: 'seat', face: 'east' }), 4: sees(up + 900, 'east', '👀', '🤣'), 11: at(stuck, [s(3600, { face: 'west', feeling: '📸' }), s(3600, { face: 'west', move: 'giggle', feeling: '😂' })]), 1: at(stuck + 900, [s(2200, { feeling: '👀' }), s(1900, { move: 'shrink', feeling: '🤦' })]), 7: sees(up + 2000, 'west', '👀', '😆', { look: 'seat', face: 'west' }),
    },
    things: [{ emoji: '🐈', at: [[400, 98, 262], [up + 1600, 98, 262], [up + 2200, 84, 288], [up + 2600, 82, 334], [up + 4600, 126, 344], [save - 900, 134, 306], [save + 3600, 134, 306], [save + 6000, 232, 262]] }, { emoji: '🪜', at: [[up - 500, 112, 318], [save + 1500, 112, 318]] }],
  };
};
// Wind from above. What the helicopter brings is warm, round and cut into eight.
const landing = (): Scene => {
  const over = 2400, down = 6400, off = 12_600;
  const blown = (late: number, face: 'west' | 'east' | 'south', sign: string) => at(over + late, [s(1300, { look: 'stand', face: 'south', feeling: '🚁' }), s(down - over - 900, { face, move: 'wobble', feeling: '💨' }), s(1900, { look: 'stand', feeling: '👀' }), s(1900, { look: 'stand', move: 'hops', feeling: sign })]);
  return {
    name: 'landing',
    cast: {
      10: [s(over - 800, { feeling: '📻' }), ...times(4, (): Step[] => [s(500, { face: 'east', move: 'left', feeling: '🚁' }), s(500, { face: 'east', move: 'right' })]), s(1100, { face: 'east', move: 'wobble', feeling: '💨', puff: true }), s(700, { face: 'east', move: 'hop', feeling: '👍' }), s(2200, { face: 'east', move: 'hops', feeling: '🍕', spark: true }), ...walk([[140, 296], [118, 288], [116, 238], [156, 238]], 56, { carry: '🍕' }), s(1700, { face: 'north', move: 'hops', carry: '🍕' }), ...walk([[156, 238], [116, 238], [118, 288], [140, 296]], 48), s(1900, { move: 'munch', feeling: '🍕' })],
      11: [s(over, { face: 'west', feeling: '👀' }), s(down - over, { face: 'west', move: 'shiver', feeling: '💨' }), s(1900, { face: 'west', move: 'hops', feeling: '👋' }), s(off - down - 1900, { face: 'west', move: 'giggle', feeling: '😊' }), s(2600, { face: 'west', move: 'hops', feeling: '👋' })],
      0: blown(500, 'west', '🍕'), 1: blown(400, 'west', '😋'), 2: blown(300, 'east', '🍕'), 3: blown(200, 'east', '😋'), 4: blown(600, 'south', '🍕'), 5: blown(500, 'west', '😋'), 8: blown(300, 'west', '🍕'), 9: blown(100, 'west', '😵'),
      6: [...blown(400, 'east', '🍕'), s(3200, {}), s(2600, { move: 'munch', feeling: '🍕' })], 7: [...blown(300, 'west', '🤩'), s(3300, {}), s(2600, { move: 'munch', feeling: '🍕' })],
    },
    things: [{ picture: 'helicopter', flip: true, at: [[300, 330, 150], [over, 210, 190], [down - 1200, 172, 280], [down, 172, 338], [off - 1400, 172, 338], [off, 170, 280], [off + 3200, -110, 130]] }],
  };
};

// The station on a quiet morning: engines out front, coffee across the road, and a yard to train in until the bell
// rings. The helicopter has its own circle.
export const rescue: Place = {
  ground: '#CCD6DD', path: '#FFF6EA', callers: ['📞', '🐈', '🍩', '🎖️'],
  floors: [stoneFloor, floor('terrain.road.asphalt', 0, 134, 216, 40), floor('terrain.grass.default', 0, 252, 216, 216, 0.72)],
  strips: [
    run('stone', 2, [0, 133], [216, 133]), run('stone', 2, [0, 175], [216, 175]), patch('road', [82, 96], [150, 96], [150, 134], [82, 134]), ...[10, 46, 158, 194].map((x) => run('stone', 1.6, [x, 154], [x + 16, 154])),
    patch('path', [-6, 176], [222, 176], [222, 252], [-6, 252]), ...gate(108), run('path', 20, [114, 240], [120, 300], [112, 480]), patch('sand', [6, 262], [76, 262], [104, 338], [118, 372], [6, 372]), round('road', 172, 324, 46, 46),
  ],
  rugs: [put('terrain.road.crosswalk', 114, 173), put('helipad', 172, 366)],
  pieces: [
    building('firehall', 116, 92), put('enginebay', 116, 100), put('hydrant', 50, 104), put('bucket', 56, 122), put('topiary', 8, 104), put('conelet', 140, 118), put('conelet', 92, 118), put('helisign', 208, 100),
    // Across the road: first aid on the left, breakfast on the right
    put('stretcher', 30, 214), put('helisign', 46, 196), put('air', 8, 200), inside('table.beige', 156, 220), put('citylight', 206, 224), put('rosepot', 88, 198), put('planter', 100, 246), put('planter', 200, 250),
    // The yard, and the tree every cat in town knows
    put('hydrant', 10, 284), put('barrel', 58, 308), ...line('beam', 362, [56, 88]), put('conelet', 20, 326), put('conelet', 84, 274), put('oakwide', 100, 322), put('cone', 24, 386), ...line('citylight', 378, [126, 212]), ...line('elm', 438, [76]), ...line('elm', 446, [150, 206]), ...line('oakwide', 472, [182]),
  ],
  food: [inside('coffee', 148, 204), inside('donuts', 164, 206)],
  life: [live('flame', 60, 298), live('waterjet', 18, 290), live('pigeon', 188, 190), live('crow', 186, 274)],
  traffic: [{ y: 152, west: true, cars: ['taxi', 'carblue', 'carred'] }, { y: 170, cars: ['ambulance', 'engine', 'van', 'ambulance'] }],
  crossing: 114,
  seats: [
    goes(sit(30, 118, stand, [[30, 126]], wash, wave, humming), coffee),
    goes(sit(74, 122, stand, [[74, 126]], wash, fixing, alarm), coffee),
    goes(sit(158, 122, stand, [[158, 126]], fixing, wash, lookAround), visit),
    sit(196, 116, { look: 'phone', face: 'south' }, [[196, 126]], call, lookAround, alarm),
    sit(30, 206, { look: 'stand', face: 'south', tuck: 5 }, [[14, 212], [14, 236]], nap, busy('🩹', '😌')),
    goes(sit(66, 214, { look: 'stand', face: 'west' }, [[66, 236]], bandage, call), coffee),
    goes(sit(134, 216, { look: 'seat', face: 'east' }, [[122, 236]], enjoy('☕'), busy('😂', '🚒')), visit),
    goes(sit(180, 216, { look: 'seat', face: 'west' }, [[188, 236]], enjoy('🍩'), alarm), drill),
    sit(32, 296, stand, [[28, 318]], spray, workout),
    sit(30, 362, stand, [[62, 370]], balance, workout),
    goes(sit(140, 296, { look: 'stand', face: 'east' }, [[122, 296]], marshal, selfie, lookAround), coffee),
    goes(sit(196, 362, stand, [[160, 376]], marshal, workout, call), drill),
  ],
  ways: [
    [[-16, 126], [30, 126], [74, 126], [114, 126], [158, 126], [232, 126]], [[114, 126], [114, 236]], [[-16, 236], [14, 236], [66, 236], [114, 236], [156, 236], [232, 236]], [[114, 236], [120, 300], [116, 370], [112, 480]], [[116, 370], [160, 376]], [[48, 312], [46, 326], [62, 370], [116, 370]], [[28, 318], [46, 326]],
  ],
  rhythm: { stay: [22, 54], pace: 46, up: 3, strangers: [9, 20] },
  passers: [
    { way: [[-16, 236], [66, 236], [114, 236], [114, 126], [232, 126]], stops: { 1: () => [s(1700, { face: 'north', feeling: '💐' })], 2: () => [s(1300, { face: 'north', feeling: '🚦' })] }, pace: 42 },
    { way: [[232, 126], [158, 126], [114, 126], [114, 236], [120, 300], [116, 370], [112, 480]], stops: { 1: () => [s(1900, { face: 'west', feeling: '🚒' }), s(1300, { move: 'hops', feeling: '🤩' })] }, pace: 44 },
    { way: [[112, 480], [116, 370], [120, 300], [114, 236], [232, 236]], pace: 92 },
  ],
  scenes: [callOut, catInTree, landing],
};
