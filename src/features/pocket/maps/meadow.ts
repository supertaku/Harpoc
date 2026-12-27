import { building, flow, goes, line, live, meadowFloor, patch, put, run, sit, spot, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, clouds, dig, enjoy, fish, humming, nap, pages, s, sniff, stroll, wave } from './acts';
import { at, claps, lasts, sees, until, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };

const water: Act = (random) => [s(3200 + random() * 1500, { move: 'sway', feeling: '💧' }), s(1200, { move: 'stretch' }), s(2600, { move: 'sway', feeling: '🌻' }), s(1500, { face: 'south', move: 'hops', feeling: pick(random, ['🐝', '😌', '🌱']) })];
const shears: Act = (random) => [s(2800 + random() * 1500, { feeling: '🐑' }), s(1300, { move: 'hop', feeling: '👋' }), s(2600, { move: 'sway', feeling: 'music' }), s(1500, { move: 'giggle', feeling: pick(random, ['🧶', '🐏', '😆']) })];
const pies = trip(74, 122, () => [s(2200, { face: 'north', feeling: '👃' }), s(1500, { face: 'north', move: 'hops', feeling: '🥧' })], enjoy('🥧'));
const cart = trip(112, 330, () => [s(1500, { carry: '🧺' }), s(1700, { move: 'dig' }), s(1200, { feeling: '😮‍💨' })]);
const bridge = trip(104, 204, () => [s(3400, { face: 'west', feeling: '🐟' }), s(1500, { face: 'west', move: 'giggle', feeling: '🪨' })]);

// The harvest goes hand to hand: tree, meadow, bridge, porch. What comes back is a pie.
const harvest = (): Scene => {
  const line: Point[] = [[150, 340], [102, 356], [62, 280], [28, 204], [92, 128], [30, 126]], gap = 1100, start = 1600;
  const apple = (k: number): Thing => ({ emoji: '🍎', at: line.flatMap(([x, y], i): [number, number, number][] => { const ms = start + k * 1500 + i * gap; return i ? [[ms - 420, (x + line[i - 1]![0]) / 2, (y + line[i - 1]![1]) / 2 - 44], [ms, x, y - 14], [ms + 260, x, y - 14]] : [[ms, x, y - 14], [ms + 260, x, y - 14]]; }) });
  const end = start + 5 * gap + 3 * 1500 + 900, pie: Point[] = [[30, 126], [36, 138], [78, 140], [104, 204], [118, 260]];
  const passes = (i: number, face: 'north' | 'west' | 'east' | 'south'): Step[] => [...until(start + i * gap - 500, [s(500, { feeling: '👀' })], { face }), ...[0, 1, 2, 3].flatMap(() => [s(700, { look: 'stand', face, move: 'hop' }), s(800, { look: 'stand', face })])];
  const feast = (steps: Step[], late: number): Step[] => [...until(end + 2600 + late, steps, { move: 'sway' }), s(1500, { move: 'hops', feeling: '🥧' }), s(2600, { move: 'munch', feeling: '😋' })];
  return {
    name: 'harvest',
    cast: { 10: feast(passes(0, 'west'), 0), 5: feast(passes(1, 'north'), 200), 8: feast(passes(2, 'north'), 300), 4: feast(passes(3, 'north'), 500), 1: feast(passes(4, 'west'), 400), 0: [...passes(5, 'south'), s(900, { move: 'hop', carry: '🧺' }), s(700, { carry: '🧺', move: 'sway' }), s(900, { puff: true, move: 'dig' }), ...walk(pie, 62, { carry: '🥧' }), s(2600, { move: 'hops', carry: '🥧', spark: true }), ...walk([...pie].reverse(), 50)], 6: sees(end - 2000, 'south', '👀', '🍎'), 7: claps(end + 3000, 'west', '😋') },
    things: [0, 1, 2, 3].map(apple),
  };
};
// Somebody left the gate open. The sheep would like to see the pumpkins.
const sheep = (): Scene => {
  const path: Point[] = [[40, 320], [76, 312], [112, 286], [118, 252], [150, 246], [186, 226]], back: Point[] = [[186, 226], [150, 250], [118, 262], [112, 290], [76, 314], [40, 330]];
  const go = walk(path, 40), home = walk(back, 52), turn = 1500 + lasts(go) + 1500;
  const herd: Point[] = [[28, 336], [40, 330], [76, 314], [112, 290], [118, 262], [134, 256]];
  const flock = (k: number): Thing => { let ms = 1200 + k * 620; const at: [number, number, number][] = [[ms, 34 - k * 6, 318 + (k % 2) * 8]]; path.forEach(([x, y], i) => { ms += i ? go[i - 1]!.ms : 500; at.push([ms, x, y - 4 + (k % 2) * 5]); }); ms = turn + k * 420; at.push([ms, 186 - k * 9, 226 + (k % 2) * 8]); back.forEach(([x, y], i) => { if (i) { ms += home[i - 1]!.ms; at.push([ms, x, y + (k % 2) * 5]); } }); at.push([ms + 1600, 26 + k * 7, 322 + (k % 2) * 8]); return { emoji: '🐑', at }; };
  return {
    name: 'sheep',
    cast: {
      9: [s(2400, { move: 'nod', feeling: 'sleepy' }), s(600, { move: 'startle', feeling: '😱' }), ...until(turn - 1500, walk(herd, 40), { face: 'east', move: 'hops', feeling: '👋' }), s(1500, { face: 'east', move: 'hops', feeling: '📣' }), s(2600, { face: 'east', move: 'hops', feeling: '👉' }), ...walk([...herd].reverse(), 46), s(1800, { move: 'nod', feeling: '😮‍💨' })],
      6: [s(4200, { move: 'dig' }), s(700, { face: 'south', move: 'startle', feeling: '🐑' }), s(turn - 4900, { face: 'south', move: 'hops', feeling: '✋' }), s(2200, { face: 'south', move: 'hops', feeling: '👋' }), s(1500, { feeling: '🎃' })],
      7: [s(4800, { move: 'dig' }), s(700, { face: 'west', move: 'startle', feeling: '😮' }), s(turn - 5500, { face: 'west', move: 'shiver', feeling: '😰' }), s(2600, { face: 'west', move: 'hops', feeling: '👏' })],
      5: sees(2600, 'north', '🐑', '😂'), 10: sees(3400, 'north', '👀', '😆'), 8: sees(2300, 'south', '😮', '🐑'), 11: at(turn + 3000, [s(2000, { feeling: '😮' })], { look: 'read' }), 1: sees(5200, 'south', '👀', '😂'), 3: sees(5600, 'south', '👀', '🐑'),
    },
    things: [0, 1, 2, 3].map(flock),
  };
};
// The bees have had enough. There is exactly one safe place, and it's wet.
const bees = (): Scene => {
  const flee: Point[] = [[150, 130], [120, 142], [84, 146], [104, 188], [104, 206], [118, 236], [150, 250], [172, 256]];
  const run = walk(flee.slice(0, 5), 96), splash = 3100 + lasts(run);
  let ms = 2600; const way: [number, number, number][] = [[1500, 156, 106], [2600, 150, 100]]; flee.slice(1, 5).forEach(([x, y], i) => { ms += run[i]!.ms; way.push([ms + 500, x, y - 24]); });
  const swarm = (k: number): Thing => ({ emoji: '🐝', at: [...way.map(([t, x, y], i): [number, number, number] => [t + k * 60, x + Math.sin(i * 2 + k) * 9, y + Math.cos(i * 3 + k * 2) * 8]), [splash + 1500 + k * 60, 108 + k * 5, 176 - k * 4], [splash + 3000 + k * 200, 150 + k * 3, 60], [splash + 3900 + k * 200, 160, 20]] });
  return {
    name: 'bees',
    cast: {
      3: [s(1500, { move: 'munch', feeling: '🍯' }), s(600, { move: 'startle', feeling: '🐝' }), s(1000, { move: 'shiver', feeling: '😱' }), ...run, s(420, { look: 'stand', to: spot(84, 214), move: 'hop', puff: true }), s(500, { move: 'shrink', tuck: 14, feeling: '💦' }), s(2600, { move: 'shrink', tuck: 16, feeling: '🫧' }), s(1500, { tuck: 14, feeling: '👀' }), s(600, { look: 'stand', to: spot(104, 206), move: 'hop', feeling: '💦' }), s(1300, { move: 'shiver', feeling: '🥶' }), ...walk([[104, 206], [104, 188], [84, 146], [120, 142], [150, 130]], 42)],
      1: sees(3300, 'east', '😱', '🙈'), 2: sees(2800, 'south', '👀', '😬'), 0: sees(3600, 'east', '🐝', '😂'), 4: sees(splash, 'east', '💦', '😂'), 8: sees(splash + 200, 'north', '👀', '🤣'), 6: at(splash, [s(900, { face: 'west', feeling: '😮' }), s(1700, { face: 'west', move: 'giggle', feeling: '😆' })]), 5: sees(splash + 500, 'north', '👀', '😂'),
    },
    things: [0, 1, 2, 3, 4].map(swarm),
  };
};

// A small farm on a bend of the river: the house and the windmill on one bank, the field, the orchard and the sheep
// on the other, and one wooden bridge that everybody has to cross.
export const meadow: Place = {
  ground: '#B2E587', path: '#F8DFAD', callers: ['✉️', '🌻', '🥧', '🧺'],
  floors: [meadowFloor],
  strips: [
    patch('clay', [122, 214], [152, 204], [214, 200], [214, 262], [138, 266]), flow('path', 12, [54, 112], [78, 142], [104, 180], [104, 212], [118, 254], [110, 300], [112, 350], [104, 480]), flow('path', 9, [118, 262], [170, 276], [232, 278]), flow('path', 8, [110, 304], [64, 316], [-10, 312]), flow('path', 8, [78, 142], [130, 140], [190, 142]),
    flow('water', 22, [236, 156], [190, 164], [146, 178], [104, 196], [62, 212], [38, 236], [-14, 246]), run('wood', 17, [104, 182], [104, 212]),
  ],
  pieces: [
    put('elm', 128, 56), put('oakwide', 150, 74), put('pear', 206, 66), put('elm', 96, 60),
    // The farmhouse
    building('sky', 54, 112), ...line('sunflower', 116, [104, 116]), put('watering', 78, 130), put('mailbox', 122, 134), put('flowercart', 14, 134), put('hedge', 6, 156), put('hedge', 40, 162), put('redflowers', 58, 164),
    // By the water
    put('reed', 40, 224), put('rock', 70, 204), put('pads', 148, 184), put('lilies', 172, 176), put('reed', 128, 198), put('elm', 14, 292), put('mat', 74, 288), put('bluebells', 32, 264),
    // The field
    ...line('sunflower', 222, [160, 174, 188, 204]), ...line('pumpkin', 240, [170, 184, 206]), ...line('seeds', 258, [150, 172, 200]), put('gardentools', 196, 280),
    // Sheep behind the fence, apples in the orchard
    ...line('fencewood', 304, [8, 24, 40]), ...line('fencewood', 372, [8, 24, 40, 56]), put('fencewood', 62, 320), put('fencewood', 62, 356), put('wagon', 116, 336), put('apple', 134, 324), put('apple', 172, 326), put('apple', 208, 320), put('applebasket', 164, 348), put('stump', 196, 368), put('daisies', 88, 372), put('pear', 200, 456), put('elm', 30, 452), put('oakwide', 150, 468),
  ],
  life: [live('mill', 186, 140), live('butterflyblue', 200, 214), live('butterflyred', 130, 292), live('frog', 60, 236), live('pigeon', 50, 132), live('crow', 178, 206)],
  seats: [
    goes(sit(30, 126, { look: 'read', face: 'south' }, [[36, 138]], pages, humming, nap), pies),
    goes(sit(92, 128, { look: 'stand', face: 'east' }, [[88, 142]], water, sniff), bridge),
    goes(sit(196, 148, stand, [[190, 146]], busy('⚙️', '🌬️'), wave), pies),
    goes(sit(150, 130, across, [[150, 140]], busy('🍯', '🐝'), sniff), bridge),
    goes(sit(28, 204, { look: 'sit', face: 'east' }, [[40, 190], [84, 176]], fish, busy('🪨', '💦')), pies),
    goes(sit(102, 356, stand, [[110, 350]], stroll('🌼', [88, 364], [116, 362]), sniff), bridge, cart),
    goes(sit(156, 244, { look: 'stand', face: 'east' }, [[136, 262]], dig('🎃', '🥕', '🥔'), wave), cart, bridge),
    goes(sit(192, 252, { look: 'stand', face: 'west' }, [[186, 274]], dig('🥔', '🪱', '🧅'), humming), cart),
    goes(sit(62, 280, { look: 'sit', face: 'east' }, [[72, 300]], enjoy('🥪'), clouds, busy('🐜', '😂')), bridge, pies),
    sit(28, 336, stand, [[44, 316]], shears, humming, wave),
    goes(sit(150, 340, { look: 'stand', face: 'north' }, [[134, 350]], dig('🍎', '🐛', '🍐'), busy('🍎', '🪜')), cart),
    sit(192, 356, { look: 'read', face: 'south' }, [[180, 368]], pages, nap, enjoy('🍎')),
  ],
  ways: [
    [[36, 138], [78, 140], [88, 142], [150, 140], [190, 146]], [[74, 122], [78, 140]], [[78, 140], [84, 176], [104, 182], [104, 212], [118, 254], [110, 300], [112, 350], [104, 480]], [[118, 262], [136, 264], [186, 276], [232, 278]], [[110, 304], [72, 304], [44, 316], [-16, 312]], [[112, 350], [134, 350], [180, 368]],
  ],
  rhythm: { stay: [22, 56], pace: 34, up: 3, strangers: [14, 26] },
  passers: [
    { way: [[104, 480], [112, 350], [110, 300], [118, 254], [104, 212], [104, 182], [78, 140], [66, 126]], stops: { 7: () => [s(1500, { face: 'north', carry: '✉️' }), s(1300, { face: 'north', move: 'hops', feeling: '👋' })] }, pace: 40 },
    { way: [[232, 278], [136, 264], [118, 262], [110, 304], [72, 304], [-16, 312]], stops: { 3: () => [s(1700, { face: 'west', feeling: '🐑' })] }, pace: 34 },
  ],
  scenes: [harvest, sheep, bees],
};
