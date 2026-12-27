import { gate, divider, floor, glass, goes, home as cosy, inside, lamp, live, put, round, run, sit, tiles, trip, wall, type Act, type Place, type Pose, type Scene } from './board';
import { busy, call, clouds, dreamUp, enjoy, humming, nap, nodOff, pages, s, scroll, selfie, wave } from './acts';
import { at, claps, drift, lasts, sees, until, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const behind: Pose = { look: 'stand', face: 'south', tuck: 5 };
const across: Pose = { look: 'stand', face: 'north' };

const cook: Act = (random) => [
  s(2600 + random() * 1500, { move: 'munch' }), s(1200, { face: 'east', feeling: '🥕' }), s(2200, { move: 'dig', feeling: '🍳' }), s(620, { move: 'startle', feeling: '🔥' }), s(1300, { face: 'south', move: 'shrink', feeling: '😅' }), s(1500, { face: 'south', move: 'hop', feeling: '😋', spark: true }),
];
const game: Act = (random) => [
  s(3400 + random() * 2000, { move: 'giggle', feeling: '🎮' }), s(900, { move: 'startle', feeling: '😱' }), s(2400, { move: 'shiver' }), s(1700, { face: 'south', move: 'hops', feeling: pick(random, ['🏆', '🎉', '😤']), spark: true }), s(1200, { move: 'stretch' }),
];
const toys: Act = (random) => [
  s(3000 + random() * 2000, { move: 'dig' }), s(1300, { move: 'giggle', feeling: '🚂' }), s(2400 + random() * 1500, { move: 'dig' }), s(1300, { move: 'hops', feeling: pick(random, ['🧸', '🚗', '🤩']) }),
];
// One sock always goes missing.
const laundry: Act = (random) => [
  s(2600 + random() * 1500, { move: 'stretch', feeling: '🧺' }), s(1300, { feeling: '🧦' }), s(1300, { face: 'east', feeling: 'what' }), s(1300, { face: 'west', feeling: '👀' }), s(1300, { face: 'south', move: 'shrink', feeling: '😤' }), s(2000, { move: 'stretch' }),
];
const grill: Act = (random) => [
  s(2600 + random() * 1500, { move: 'sway', feeling: '🌭' }), s(900, { move: 'startle', feeling: '🔥' }), s(1500, { move: 'shiver', feeling: '💨' }), s(2600, { move: 'munch' }), s(1500, { face: 'south', move: 'hops', feeling: '😋' }),
];
const vanity: Act = (random) => [s(3000 + random() * 1500, { move: 'munch' }), s(1300, { move: 'sway', feeling: '💅' }), s(1200, { face: 'south', move: 'hop', feeling: pick(random, ['😎', '💋', '✨']), spark: true }), s(2600)];
const fridge = trip(110, 113, () => [s(1700, { face: 'north', feeling: '🤔' }), s(900, { face: 'north', move: 'dig' }), s(1300, { feeling: '🍦', move: 'hops' })], enjoy('🍦'));
const hearth = trip(52, 224, () => [s(2600, { face: 'north', feeling: '🔥' }), s(1500, { move: 'stretch', feeling: '😌' })]);
const door = trip(113, 316, () => [s(1500, { feeling: '👀' }), s(1300, { move: 'hops', feeling: '👋' }), s(900, { carry: '📦', feeling: '😮' })], busy('📦', '😍'));
const sausage = trip(56, 330, () => [s(1700, { face: 'west', feeling: '🤤' }), s(1300, { face: 'west', move: 'hops', feeling: '🌭' })], enjoy('🌭'));

// Breakfast goes wrong. The alarm wakes everyone but the one who is asleep, and lunch comes from the garden.
const burnt = (random: () => number): Scene => {
  const out: Point[] = [[24, 120], [24, 128], [40, 164], [113, 164], [113, 312], [116, 340], [86, 344]], back: Point[] = [[86, 344], [116, 340], [113, 312], [113, 164], [112, 146]];
  const outside = 4400 + lasts(walk(out, 84)), served = outside + 4400 + lasts(walk(back, 56));
  const alarmed = (late: number, then: string): Step[] => at(3500 + late, [s(460, { look: 'stand', move: 'startle', feeling: '🚨' }), s(2600, { look: 'stand', move: 'shiver', feeling: '🙉' }), s(1700, { move: 'giggle', feeling: then })]);
  const eats = (late: number, first: Step[]) => until(served + late, first, { move: 'sway' }).concat(s(1500, { move: 'hops', feeling: '😋' }), s(3000, { move: 'munch', feeling: '🌭' }));
  return {
    name: 'burnt',
    cast: {
      0: [s(2600, { move: 'dig', feeling: '🍳' }), s(500, { move: 'startle', feeling: '🔥' }), s(1300, { move: 'shiver', feeling: '😱' }), ...walk(out, 84, { carry: '🍳' }), s(1500, { face: 'west', move: 'shrink', feeling: '😭' }), s(1600, { face: 'west', feeling: '🥺' }), s(1300, { face: 'west', move: 'hops', carry: '🌭' }), ...walk(back, 56, { carry: '🌭' }), s(2600, { face: 'west', move: 'hops', carry: '🌭', feeling: '😅', spark: true }), ...walk([[112, 146], [113, 164], [40, 164], [24, 128], [24, 120]], 46)],
      1: eats(300, at(3500, [s(460, { move: 'startle', feeling: '🚨' }), s(700, { move: 'left', feeling: '💨' }), s(700, { move: 'right', feeling: '💨' }), s(700, { move: 'left', feeling: '💨' }), s(700, { move: 'right', feeling: '💨' }), s(1500, { feeling: '😮‍💨' })])),
      2: eats(700, alarmed(150, '😂')), 3: at(served - 600, [s(1600, { feeling: '👃' }), s(1500, { look: 'stand', move: 'startle', feeling: '🌭' }), s(1700, { look: 'stand', move: 'stretch', feeling: '😋' })], { feeling: 'sleepy' }),
      4: alarmed(200, '😅'), 5: alarmed(600, '🙄'), 6: alarmed(450, '😂'), 7: alarmed(700, '🍕'), 8: alarmed(800, '😆'),
      9: at(outside - 900, [s(900, { face: 'east', feeling: '👀' }), s(1500, { face: 'east', move: 'giggle', feeling: '😂' }), s(1600, { face: 'east', feeling: '😏' }), s(1500, { face: 'east', move: 'hops', feeling: '🌭' })], { move: 'sway' }),
      10: sees(outside - 200, 'south', '👀', pick(random, ['🙈', '😂'])),
    },
    things: [...drift(['💨', '☁️'], [[24, 98], [30, 96], [20, 98], [28, 94], [24, 98]], 2700, 420, 46), { emoji: '🚨', at: [[3400, 64, 74], [7800, 64, 74]] }],
  };
};
// The lights go out, and suddenly everybody wants to sit by the fire.
const blackout = (): Scene => {
  const candle: Point[] = [[88, 131], [108, 131], [113, 164], [113, 250], [52, 250], [52, 236]], couch: Point[] = [[154, 238], [154, 246], [113, 252], [100, 284], [66, 290]], child: Point[] = [[180, 278], [164, 278], [150, 256], [113, 256]];
  const on = 14_600, dark: Step[] = [s(1100, { move: 'munch' }), s(460, { move: 'startle', feeling: '😱' })];
  const round = (way: Point[], late: number, face: 'north' | 'west'): Step[] => [...until(on, [...dark, s(late, { move: 'shiver', feeling: '😰' }), ...walk(way, 40, way === candle ? { carry: '🕯️' } : {}), s(3000, { face, feeling: '👂' }), s(460, { face, move: 'startle', feeling: '👻' }), s(1500, { face, move: 'shrink', feeling: '🙈' })], { face, move: 'sway' }), s(1700, { face: 'south', move: 'hops', feeling: '💡', spark: true }), ...walk([...way].reverse(), 44)];
  const light = (steps: Step[]): Step[] => [...until(on, steps, { feeling: undefined }), s(1700, { move: 'hops', feeling: '🎉', spark: true })];
  return {
    name: 'blackout', dim: [1000, on, 0.66], glow: [[50, 226, 60], [100, 252, 34]],
    cast: {
      1: round(candle, 1500, 'north'), 7: round(couch, 700, 'north'), 8: round(child, 300, 'west'),
      0: light([...dark, s(1300, { face: 'south', feeling: '🔦' }), s(2000, { face: 'west', feeling: 'what' }), s(2000, { face: 'east', feeling: 'what' })]), 2: light([...dark, s(2500, { move: 'shrink', feeling: '😨' }), s(1500, { feeling: '🥱' })]),
      4: light([...dark, s(1600, { face: 'south', feeling: '💄' }), s(2600, { face: 'south', move: 'shiver', feeling: '😰' })]),
      5: light([s(1100), s(1300, { look: 'stand', feeling: '😏' }), s(3400, { look: 'read' }), s(2400, { feeling: '👻' }), s(1300, { feeling: '🌲' }), s(2100, { feeling: '🐺' }), s(1700, { move: 'giggle', feeling: '😂' })]),
      6: light([...dark, s(5400, { feeling: '🍿', move: 'munch' }), s(3200, { feeling: '😮' }), s(460, { move: 'startle', feeling: '😱' })]),
      9: sees(1300, 'north', 'what', '🤷'), 11: sees(1700, 'north', '🌚', '😶'),
    },
  };
};
// Counting to three takes a child about four seconds. The best hiding place is behind the washing.
const seek = (): Scene => {
  const hide: Point[] = [[154, 238], [154, 246], [113, 252], [113, 312], [120, 342], [140, 356], [150, 348]];
  const hunt: Point[] = [[180, 278], [164, 278], [150, 256], [113, 252], [104, 252]], up: Point[] = [[104, 252], [113, 252], [113, 164], [110, 146]], across2: Point[] = [[110, 146], [113, 164], [140, 160], [166, 156]], home2: Point[] = [[166, 156], [140, 160], [113, 164], [113, 252], [150, 256], [164, 278], [180, 278]];
  const go = 4300, sofa = go + lasts(walk(hunt, 60)), kitchen = sofa + 2600 + lasts(walk(up, 60)), bedroom = kitchen + 2400 + lasts(walk(across2, 60)), end = bedroom + 3000 + lasts(walk(home2, 50));
  const hides = (found: number): Step[] => [s(1500, { feeling: '😏' }), s(found - 1500, { move: 'shrink', feeling: '🤫' }), s(460, { move: 'startle', feeling: '😱' }), s(1900, { move: 'giggle', feeling: '😂' })];
  return {
    name: 'hide and seek',
    cast: {
      8: [s(700, { look: 'stand', face: 'north', feeling: '🙈' }), ...['3️⃣', '2️⃣', '1️⃣'].map((feeling) => s(1000, { look: 'stand', face: 'north', feeling })), s(600, { look: 'stand', move: 'hop', feeling: '🔍' }), ...walk(hunt, 60), s(900, { face: 'west', feeling: '👀' }), s(1700, { face: 'west', move: 'hops', feeling: '👉' }), ...walk(up, 60), s(900, { face: 'west', feeling: '👀' }), s(1500, { face: 'west', move: 'hops', feeling: '👉' }), ...walk(across2, 60), s(1200, { face: 'north', feeling: '🤔' }), s(1800, { face: 'east', move: 'shrink', feeling: '🤷' }), ...walk(home2, 50), s(1700, { look: 'stand', move: 'hops', feeling: '😤' })],
      6: hides(sofa + 900), 1: hides(kitchen + 900), 2: at(kitchen, [s(1700, { feeling: '🤫' }), s(1500, { move: 'giggle', feeling: '😂' })]), 4: at(bedroom, [s(1200, { face: 'west', feeling: '👋' }), s(1700, { face: 'south', move: 'giggle', feeling: '🤫' })], { move: 'munch' }),
      7: [s(500, { feeling: '😏' }), ...until(end - 500, [...walk(hide, 78), s(1500, { face: 'north', feeling: '🤫' }), s(3000, { face: 'north', move: 'shrink' })], { face: 'north', move: 'giggle', feeling: '🤭' }), ...walk([...hide].reverse(), 60), s(2000, { face: 'south', move: 'hops', feeling: '🏆', spark: true })],
      11: at(go, [s(2000, { face: 'west', feeling: '👀' }), s(1800, { face: 'north', move: 'giggle', feeling: '🤫' })], { move: 'sway' }), 5: claps(end + 1800, 'south', '👏', 1800, { look: 'read' }),
    },
  };
};

// A family house with the front cut away: the kitchen and the bedroom upstairs, the fire and the playroom below,
// and a garden with a grill, a paddling pool and the washing on the line.
export const home: Place = {
  indoor: true, ground: '#D5B88F', callers: ['📦', '🍕', '💌', '🥧'],
  floors: [
    floor('terrain.grass.default', 0, 0, 216, 56), tiles('kitchen', 0, 88, 124, 82), tiles('bedroom', 124, 88, 92, 90), tiles('home', 0, 202, 128, 94), tiles('home', 98, 168, 30, 50), tiles('library', 128, 208, 88, 88),
    floor('terrain.grass.default', 0, 312, 216, 156, 0.86), floor('terrain.town.pier', 0, 296, 216, 18),
  ],
  walls: [wall('kitchen', 88, 0, 124), wall('bedroom', 88, 124, 92), wall('home', 202, 0, 98), wall('playroom', 208, 128, 88)],
  strips: [...gate(120), run('path', 20, [114, 314], [124, 352], [122, 400], [124, 480]), round('water', 30, 372, 25, 13)],
  rugs: [inside('rug.red', 50, 272), inside('rug.town', 176, 288), inside('rug.leaf', 172, 160), inside('rug.runner', 113, 312)],
  pieces: [
    put('elm', 28, 55), put('bush', 84, 57), put('oakwide', 158, 56), put('bush', 204, 57),
    // Kitchen
    cosy('stove', 24, 106), inside('curtain.red', 62, 85), inside('sideboard', 52, 106), inside('sideboard', 76, 106), inside('fridge', 110, 103), inside('dining.table', 86, 158), inside('cabinet.glass', 14, 164), inside('plant.big', 40, 162),
    ...divider(124, 56, 144),
    // Bedroom
    put('furniture.bed.double.blue', 152, 136), inside('picture.night', 152, 78), inside('curtain.open', 178, 85), cosy('vanity', 201, 110), cosy('cupboard', 206, 166), inside('plant.tall', 134, 104),
    // By the fire
    inside('fireplace', 50, 212), inside('painting.landscape', 80, 196), inside('armchair.tan', 20, 240), inside('sofa.wide', 84, 242), cosy('clockcase', 8, 212), lamp(112, 236), cosy('tea', 50, 270), ...divider(128, 176, 232), ...divider(128, 262, 296),
    // The playroom
    inside('bed.stripe.green', 203, 246), inside('teddy', 142, 262), inside('shelf.blue', 178, 218),
    // The garden
    put('grill', 34, 344), put('table', 24, 334), put('bucket', 52, 372), put('sunbedorange', 92, 362), put('ballbeach', 108, 374), put('petunia', 198, 372), put('planter', 160, 316), put('planter', 196, 316), put('hedge', 14, 316), put('hedge', 46, 316), put('hedge', 78, 316), put('roses', 146, 376), put('pear', 206, 460), put('gardenbird', 136, 340),
  ],
  glass: [glass(0, 276, 40, 20), glass(60, 276, 38, 20), glass(140, 276, 76, 20)],
  food: [inside('coffee.machine', 48, 90), inside('fruit', 76, 88), inside('meal', 80, 140), inside('coffee', 94, 142)],
  life: [live('omelette', 24, 84), live('television', 154, 202), live('cat', 52, 284), live('toybox', 198, 270), live('laundry', 176, 356), live('ring', 24, 380), live('butterflyblue', 146, 344)],
  seats: [
    sit(24, 120, across, [[24, 128]], cook, humming, enjoy('🍎')),
    goes(sit(88, 131, behind, [[108, 131]], enjoy('🥞'), pages, call), fridge),
    goes(sit(62, 152, { look: 'seat', face: 'east' }, [[62, 164]], enjoy('☕'), busy('📰', '🥱'), scroll), fridge, door),
    goes(sit(152, 124, { look: 'sleep', face: 'south' }, [[172, 128], [172, 152]], nap), fridge),
    goes(sit(199, 122, across, [[196, 132]], vanity, selfie), hearth),
    goes(sit(20, 234, { look: 'read', face: 'south', tuck: 7 }, [[20, 250]], pages, nodOff, enjoy('☕')), hearth, fridge),
    goes(sit(84, 235, { look: 'phone', face: 'south', tuck: 7 }, [[84, 252]], scroll, enjoy('🍿'), nodOff), fridge, door),
    goes(sit(154, 238, across, [[154, 246]], game, dreamUp('🎮')), fridge, sausage),
    goes(sit(180, 278, { look: 'sit', face: 'west' }, [[164, 278]], toys, busy('🧸', '🚗')), sausage, hearth),
    sit(60, 356, { look: 'stand', face: 'west' }, [[70, 352]], grill, humming, wave),
    goes(sit(92, 354, { look: 'phone', face: 'south', tuck: 7 }, [[92, 368]], nap, scroll, clouds), sausage),
    goes(sit(178, 366, across, [[166, 370]], laundry, humming, wave), door),
  ],
  ways: [
    [[24, 128], [40, 164], [62, 164], [113, 164]], [[108, 131], [113, 164]], [[172, 152], [140, 160], [113, 164]], [[196, 132], [186, 150], [172, 152]], [[110, 113], [108, 131]],
    [[113, 164], [113, 252], [113, 312], [120, 342], [122, 376], [124, 480]], [[20, 250], [84, 252], [113, 252]], [[52, 224], [52, 251]], [[113, 252], [154, 246]], [[113, 252], [150, 256], [164, 278]],
    [[120, 342], [56, 330], [70, 352]], [[122, 376], [92, 368]], [[122, 376], [166, 370]],
  ],
  rhythm: { stay: [28, 70], pace: 38, up: 2, strangers: [18, 34] },
  passers: [
    { way: [[124, 480], [122, 376], [120, 342], [113, 320]], stops: { 3: () => [s(1500, { face: 'north', carry: '📦' }), s(1200, { face: 'north', move: 'hops', feeling: '🔔' }), s(1400, { feeling: '👋' })] }, pace: 44 },
    { way: [[124, 480], [122, 376], [120, 342], [113, 252], [113, 164], [100, 150]], stops: { 5: () => [s(1300, { carry: '🛍️' }), s(1700, { move: 'hops', feeling: '😮‍💨' })] }, pace: 40 },
  ],
  scenes: [burnt, blackout, seek],
};
