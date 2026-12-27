import { goes, home, inside, line, live, put, round, run, sit, spot, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, dreamUp, enjoy, fixing, nap, pages, s, selfie, sniff, stars } from './acts';
import { at, until, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };

// No weight at all: up, over, and gently down again.
const float = (x: number, y: number): Act => (random) => [
  s(700, { move: 'shrink' }), s(2200, { to: spot(x, y - 10), feeling: '😮' }), s(2400 + random() * 1500, { spin: true, move: 'wobble' }), s(1800, { to: spot(x + 6, y - 13), move: 'sway', feeling: pick(random, ['🪐', '🤩', '🙃']) }), s(2400, { to: spot(x, y) }), s(1200, { move: 'wobble', feeling: '😵' }),
];
// Copies the robot, which copies back.
const robot: Act = (random) => [
  s(1500 + random() * 700, { feeling: '👋', move: 'hops' }), s(1700, { move: 'wobble', feeling: '🤖' }), s(1700, { spin: true, move: 'wobble' }), s(1700, { move: 'wobble', feeling: '🤖' }), s(1300, { move: 'giggle', feeling: pick(random, ['😆', 'love']) }),
];
// Somebody waves from up there.
const visitor: Act = (random) => [
  s(2400 + random() * 1500, { feeling: '🛸' }), s(460, { move: 'startle', feeling: 'oh' }), s(1500, { move: 'shiver', feeling: '👽' }), s(1650, { move: 'hops', feeling: '👋' }), s(1300, { move: 'giggle', feeling: pick(random, ['😆', '🤩', '😳']) }),
];
const polish: Act = (random) => [s(2600 + random() * 1500, { move: 'giggle', feeling: '🧽' }), s(1500, { move: 'stretch' }), s(2600, { move: 'giggle', feeling: '🧽' }), s(1500, { move: 'hop', feeling: '😎', spark: true })];
const desk: Act = (random) => [s(3000 + random() * 1800, { move: 'munch' }), s(1200, { feeling: pick(random, ['📡', '🛰️', '🔴']) }), s(2600 + random() * 1500, { move: 'munch' }), s(1300, { face: 'south', move: 'hops', feeling: '👍' })];
const launch: Act = () => [...['3️⃣', '2️⃣', '1️⃣'].map((feeling) => s(900, { feeling })), s(900, { move: 'startle', feeling: '🚀', puff: true }), s(2200, { move: 'hops', feeling: '👏', spark: true })];
const cafe = trip(160, 366, () => [s(1700, { face: 'north', feeling: '☕' }), s(1300, { face: 'north', move: 'hops', feeling: '🍩' })], enjoy('☕'));
const garden = trip(58, 232, () => [s(2200, { face: 'north', move: 'munch', feeling: '🌸' }), s(1300, { face: 'north', move: 'giggle', feeling: '🌱' })], busy('🍅', '😋'));
const window = trip(108, 262, () => [s(3000, { feeling: '🌍' }), s(1500, { move: 'sway', feeling: '🥹' })], dreamUp('🏠'));

const everyone = Array.from({ length: 12 }, (_, i) => i);
const places: Point[] = [[34, 122], [82, 116], [132, 116], [182, 122], [30, 206], [68, 218], [148, 214], [188, 206], [30, 314], [66, 340], [138, 350], [184, 350]];
// Somebody leaned on the wrong lever.
const gravity = (random: () => number): Scene => {
  const off = 2200, on = 10_600;
  return {
    name: 'no gravity',
    cast: Object.fromEntries(everyone.map((i) => {
      const [x, y] = places[i]!, side = i % 2 ? 7 : -7, high = 12 + ((i * 5) % 9), late = (i * 170) % 900;
      const before: Step[] = i === 2 ? [s(900, { feeling: '😪' }), s(700, { move: 'nod', feeling: '🔴' }), s(600, { move: 'startle', feeling: 'oh' })] : [s(off, {})];
      return [i, [...before, s(1700 + late, { look: 'stand', to: spot(x + side / 2, y - high / 2), move: 'wobble', feeling: '😮' }), s(2100, { look: 'stand', to: spot(x + side, y - high), spin: true, move: 'sway' }),
        s(2300, { look: 'stand', to: spot(x - side / 2, y - high + 4), ...(i % 3 === 1 ? { spin: true } : {}), move: 'wobble', feeling: pick(random, ['🙃', '🤩', '😵‍💫', '🪐']) }), s(on - off - 6100 - late, { look: 'stand', to: spot(x, y - high), move: 'sway', feeling: i === 1 ? '👉' : undefined }),
        s(260, { look: 'stand', to: spot(x, y), rush: true }), s(1500, { look: 'stand', move: 'flop', puff: true, feeling: '😵' }), i === 2 ? s(2400, { look: 'stand', face: 'south', move: 'shrink', feeling: '😳' }) : s(2400, { look: 'stand', face: 'south', move: 'giggle', feeling: pick(random, ['😂', '😅', '😮‍💨']) })] as Step[]];
    })),
    things: ([['☕', 154, 334], ['🍩', 168, 336], ['🪴', 46, 236], ['🧦', 44, 322], ['🔧', 168, 214], ['🍅', 60, 206], ['📎', 108, 104], ['🥪', 160, 350]] as const).map(([emoji, x, y], i): Thing => ({ emoji, at: [[off, x, y], [off + 2600, x + (i % 2 ? 14 : -14), y - 26 - (i % 3) * 8], [off + 5200, x + (i % 2 ? -8 : 10), y - 40 + (i % 3) * 9], [on - 100, x + 6, y - 34], [on + 240, x, y + 2], [on + 1500, x, y + 2]] })),
  };
};
// First contact. Both sides practised a wave.
const contact = (): Scene => {
  const land = 4200, gift = 8200, leave = 12_800;
  const way: Point[] = [[148, 214], [136, 226], [108, 240], [108, 262]];
  const crowd = (late: number, face: 'south' | 'north' | 'east' | 'west'): Step[] => at(1600 + late, [s(900, { look: 'stand', face: 'north', feeling: '🛸' }), s(land - 2000 - late, { look: 'stand', face, move: 'shiver', feeling: '😨' }), s(2600, { look: 'stand', face, feeling: '👽' }), s(leave - land - 3300, { look: 'stand', face, move: 'hops', feeling: '👋' }), s(2200, { look: 'stand', face: 'north', move: 'hops', feeling: '👋' })]);
  return {
    name: 'first contact', glow: [[108, 290, 50]], dim: [1900, leave + 900, 0.3],
    cast: {
      6: [s(1700, { feeling: '📡' }), s(700, { move: 'startle', feeling: '🛸' }), ...until(gift - 2400, walk(way, 34), { look: 'stand', face: 'south', move: 'shiver', feeling: '😬' }), s(1200, { look: 'stand', face: 'south', move: 'hops', feeling: '👋' }), s(1300, { look: 'stand', face: 'south', move: 'nod', feeling: '🍪' }), s(1900, { look: 'stand', face: 'south', move: 'startle', feeling: '🤝' }), s(leave - gift - 1900, { look: 'stand', face: 'south', move: 'hops', feeling: '🪐', spark: true }), ...walk([...way].reverse(), 34, { carry: '🪐' }), s(1900, { move: 'giggle', feeling: '🥹' })],
      0: crowd(100, 'south'), 1: crowd(0, 'south'), 2: crowd(200, 'south'), 3: crowd(300, 'south'), 4: crowd(500, 'east'), 5: crowd(400, 'east'), 7: crowd(300, 'west'), 8: crowd(1500, 'east'), 9: crowd(700, 'east'), 10: crowd(600, 'north'), 11: crowd(800, 'west'),
    },
    things: [{ emoji: '🛸', at: [[1200, 236, 40], [2600, 150, 150], [land, 108, 300], [leave - 900, 108, 300], [leave + 300, 90, 160], [leave + 1700, -20, 20]] }, { emoji: '👽', at: [[land + 700, 108, 300], [land + 1700, 108, 286], [gift + 2600, 108, 284], [leave - 1000, 108, 300]] }, { emoji: '🍪', at: [[gift - 1200, 108, 250], [gift - 300, 108, 276]] }, { emoji: '🪐', at: [[gift, 108, 276], [gift + 900, 108, 254]] }],
  };
};
// Red light, bad news, and one rock that misses everything except the pizza.
const meteors = (random: () => number): Scene => {
  const hit = 7200, clear = 10_400;
  const posts: Record<number, [string, string]> = { 1: ['🚨', '🔴'], 2: ['⌨️', '🔴'], 0: ['☄️', '👉'], 3: ['📡', '👉'], 6: ['🔧', '⚡'], 7: ['🔧', '⚡'] };
  return {
    name: 'meteors', dim: [900, clear, 0.42],
    cast: Object.fromEntries(everyone.map((i) => {
      const post = posts[i];
      return [i, [s(900 + i * 60), s(520, { look: 'stand', move: 'startle', feeling: '🚨' }), s(2300 - i * 60, { look: 'stand', move: post ? 'munch' : 'shiver', feeling: post ? post[0] : '😰' }), s(hit - 3720, { look: 'stand', move: post ? 'munch' : 'shrink', feeling: post ? post[1] : '🙈' }), s(700, { look: 'stand', move: 'startle', feeling: '💥' }), s(clear - hit - 700, { look: 'stand', move: 'wobble', feeling: i === 10 ? '🍕' : '👀' }), i === 10 ? s(2600, { look: 'stand', move: 'shrink', feeling: '😭' }) : i === 11 ? s(2600, { look: 'stand', face: 'west', move: 'giggle', feeling: '😂' }) : s(2600, { look: 'stand', move: 'hops', feeling: pick(random, ['😮‍💨', '🎉', '👏']) })] as Step[]];
    })),
    things: [
      ...Array.from({ length: 9 }, (_, i): Thing => { const ms = 1700 + i * 620, y = [30, 160, 260, 70, 300, 150, 400, 250, 60][i]!; return { emoji: '☄️', at: [[ms, 240, y - 70], [ms + 1500, -24, y + 60]] }; }),
      { emoji: '☄️', at: [[hit - 1300, 240, 210], [hit, 160, 338]] }, { emoji: '💥', at: [[hit, 160, 336], [hit + 900, 160, 332]] }, { emoji: '🍕', at: [[1200, 160, 336], [hit, 160, 336], [hit + 700, 176, 290], [hit + 1500, 214, 330], [hit + 2600, 240, 400]] },
    ],
  };
};

const starsOut = Array.from({ length: 46 }, (_, i): [number, number, number] => [(i * 71 + 13) % 216, (i * 113 + 29) % 468, i % 7 ? 0.7 : 1.3]);
const room = (x: number, y: number, rx: number, ry: number, inside_: 'stone' | 'grass' | 'wood' = 'stone') => [round('glass', x, y, rx + 4, ry + 4), round('stone', x, y, rx + 1.5, ry + 1.5), round(inside_, x, y, rx - 2, ry - 2)];
// A station of round rooms joined by glass corridors, with a very long way down between them: the bridge on top, the
// garden and the workshop, the bunks and the café, and the airlock in the middle.
export const orbit: Place = {
  ground: '#37336B', path: '#E6F8FF', callers: ['🛸', '📦', '🪐', '🍕'],
  floors: [],
  strips: [
    ...starsOut.map(([x, y, r]) => round('stone', x, y, r, r)), round('clay', 204, 262, 26, 26), run('sand', 3, [168, 274], [204, 262], [240, 250]), round('water', 4, 262, 15, 15), round('grass', 0, 258, 8, 6), round('sand', 104, 402, 7, 7),
    run('glass', 20, [108, 116], [108, 330]), run('stone', 14, [108, 116], [108, 330]), run('glass', 20, [48, 210], [168, 210]), run('stone', 14, [48, 210], [168, 210]), run('glass', 20, [46, 330], [162, 338]), run('stone', 14, [46, 330], [162, 338]),
    // A landing of its own for the exit door
    run('glass', 14, [40, 350], [28, 444]), run('stone', 8, [40, 350], [28, 444]), ...room(28, 446, 20, 9),
    ...room(108, 108, 100, 34), ...room(48, 212, 44, 36, 'grass'), ...room(168, 210, 44, 34), ...room(46, 330, 42, 38, 'wood'), ...room(162, 340, 50, 40), ...room(108, 272, 26, 22),
  ],
  pieces: [
    // The bridge
    put('dish', 24, 98), put('antenna', 52, 88), put('antenna', 166, 88), put('dish', 194, 98), inside('workstation', 82, 106), inside('workstation.mic', 132, 106), put('vent', 108, 94), put('topiary', 14, 122), put('topiary', 206, 122),
    // Garden, workshop
    ...line('orchid', 198, [44, 62]), put('sedum', 28, 226), put('sunflower', 10, 208), put('urn', 86, 206), put('watering', 48, 236), put('violets', 62, 244), put('solar', 168, 206), put('air', 204, 220), put('goods', 172, 238),
    // Bunks and café
    put('bagblue', 30, 324), put('bagpink', 64, 312), put('basket', 48, 358), home('books', 80, 326), inside('table.check', 160, 360), home('fern', 208, 342), inside('coffee.machine', 160, 314),
  ],
  food: [inside('coffee', 154, 344), inside('donuts', 168, 346)],
  life: [live('screens', 108, 88), live('robot', 126, 198), live('carrier', 40, 158), live('carrier', 190, 292), live('butterflyblue', 48, 206), live('robot', 108, 298)],
  seats: [
    goes(sit(34, 122, stand, [[52, 128]], stars, visitor, selfie), window),
    goes(sit(82, 116, across, [[90, 126]], desk, fixing), cafe),
    goes(sit(132, 116, across, [[126, 126]], desk, launch, dreamUp('🚀')), window),
    goes(sit(182, 122, stand, [[164, 128]], visitor, stars, busy('📡', '👽')), cafe),
    goes(sit(30, 206, stand, [[40, 216]], sniff, busy('🌱', '🌸'), pages), window),
    goes(sit(68, 218, stand, [[74, 212]], sniff, float(68, 218)), cafe),
    goes(sit(148, 214, { look: 'stand', face: 'west' }, [[136, 212]], robot, fixing), garden),
    goes(sit(188, 206, { look: 'stand', face: 'west' }, [[182, 220], [150, 222]], polish, fixing, float(188, 206)), garden),
    sit(30, 314, { look: 'sleep', face: 'south' }, [[46, 332]], nap),
    goes(sit(66, 340, stand, [[74, 336]], float(66, 340), pages, stars), garden),
    goes(sit(138, 350, { look: 'seat', face: 'east' }, [[132, 336]], enjoy('☕'), busy('🪐', '😂')), window),
    goes(sit(184, 350, { look: 'seat', face: 'west' }, [[188, 334], [172, 326]], enjoy('🍩'), busy('👽', '😱')), garden),
  ],
  ways: [
    [[52, 128], [90, 126], [108, 128], [126, 126], [164, 128]], [[108, 128], [108, 212], [108, 262], [108, 334]], [[40, 216], [58, 232], [74, 212], [108, 212], [136, 212], [150, 222]], [[46, 332], [74, 336], [108, 334], [132, 336], [172, 326]], [[132, 336], [120, 356], [138, 370], [160, 366]],
  ],
  rhythm: { stay: [28, 66], pace: 22, up: 3, strangers: [26, 50] },
  passers: [
    { way: [[52, 128], [90, 126], [108, 128], [108, 212], [108, 262], [108, 334], [74, 336], [46, 332]], stops: { 4: () => [s(1900, { feeling: '🌍' })] }, pace: 22 },
  ],
  scenes: [gravity, contact, meteors],
};
