import { divider, floor, goes, home as cosy, inside, lamp, live, put, round, run, sit, spot, tiles, trip, wall, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, dreamUp, enjoy, inbox, nodOff, pages, paperPlane, s, scroll, wave } from './acts';
import { at, lasts, until, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const behind: Pose = { look: 'stand', face: 'south', tuck: 5 };
const across: Pose = { look: 'stand', face: 'north' };
const eastward: Pose = { look: 'seat', face: 'east' }, westward: Pose = { look: 'seat', face: 'west' };

const hush: Act = (random) => [
  s(3400 + random() * 2000, { move: 'munch' }), s(700, { face: 'west' }), s(1700, { face: 'west', move: 'hop', feeling: '🤫' }), s(2600 + random() * 1500, { move: 'munch' }), s(700, { face: 'east' }), s(1700, { face: 'east', feeling: '👀' }), s(1300, { feeling: '😌' }),
];
// Up for one book, a wobble at the top, and down again.
const climb: Act = (random) => [
  s(1300, { feeling: '🤔' }), s(1300, { look: 'walk', to: spot(30, 104) }), s(1500 + random() * 800, { move: 'stretch' }), s(1300, { move: 'wobble', feeling: '😱' }),
  s(420, { to: spot(30, 118), rush: true, puff: true, move: 'hop' }), s(900, { face: 'south', move: 'hop', feeling: pick(random, ['📕', '📗', '📘']), spark: true }), s(4600 + random() * 2600, { look: 'read', face: 'south' }),
];
const browse: Act = (random) => [s(2600 + random() * 1500), s(1200, { feeling: '🤔' }), s(900, { move: 'stretch' }), s(4600 + random() * 2000, { look: 'read', face: 'south' }), s(1200, { feeling: pick(random, ['😮', '🙄', 'love']) }), s(1500)];
const tell: Act = (random) => [
  s(4400 + random() * 2000, { look: 'read' }), s(1400, { look: 'read', move: 'wobble', feeling: pick(random, ['🐉', '🐺', '👻']) }), s(4000 + random() * 2000, { look: 'read' }), s(1500, { look: 'read', move: 'giggle', feeling: pick(random, ['🏰', '🌟', '🦄']) }),
];
const listen: Act = (random) => [
  s(4000 + random() * 2500), s(1500, { move: 'hop', feeling: pick(random, ['😮', '😱', 'oh']) }), s(3600 + random() * 2500), s(1500, { move: 'giggle', feeling: pick(random, ['love', '😂', '🤩']) }),
];
// A very old book that turns its own pages.
const wonder: Act = (random) => [
  s(3000 + random() * 1500), s(520, { move: 'startle', feeling: 'oh' }), s(2400 + random() * 1500, { move: 'shiver' }), s(1500, { move: 'hops', feeling: '✨', spark: true }),
];
const leaf = trip(76, 112, () => [s(2600, { face: 'north', feeling: '🤔' }), s(900, { face: 'north', move: 'stretch' }), s(900, { move: 'hop', carry: '📘' })], pages);
const map = trip(146, 112, () => [s(2200, { face: 'north', feeling: '🗺️' }), s(1300, { face: 'north', move: 'giggle', feeling: '🤓' })], dreamUp('🧭'));
const shelf = trip(190, 262, () => [s(2600, { face: 'east', feeling: '📚' }), s(900, { face: 'east', move: 'dig' }), s(800, { carry: '📕' })], pages);
const returns = trip(24, 262, () => [s(1500, { face: 'west', carry: '📚' }), s(2200, { face: 'west', move: 'dig' }), s(1200, { feeling: '😌' })]);
const ask = trip(128, 254, () => [s(1500, { face: 'north', feeling: '💬' }), s(1500, { face: 'north', move: 'giggle', feeling: '🤫' })], pages);

// The loudest sound this room has ever heard, and then the second loudest.
const sneeze = (): Scene => {
  const boom = 4100, shush = boom + 3200, again = shush + 4300;
  const all = (late: number, face: 'north' | 'west' | 'east' | 'south', first: string): Step[] => [
    ...at(boom + late, [s(460, { move: 'startle', feeling: first }), s(1700, { face, feeling: '😠' })], { look: 'read' }), s(Math.max(100, shush - boom - late - 2160)), s(1500, { move: 'hop', feeling: '🤫' }), s(again - shush - 1500 + late / 2, { look: 'read' }), s(460, { move: 'startle', feeling: '😮' }), s(2600, { move: 'giggle', feeling: '😂' }),
  ];
  return {
    name: 'sneeze',
    cast: {
      0: [s(1100, { feeling: '📕' }), s(900, { move: 'dig', feeling: '💨' }), s(1100, { move: 'stretch', feeling: '😣' }), s(1000, { move: 'stretch', feeling: '🤧' }), s(620, { move: 'sneeze', feeling: '💥', puff: true }), s(1500, { face: 'south', move: 'shrink', feeling: '😳' }), s(3000, { face: 'south', move: 'shrink', feeling: '🙏' }), s(again - boom - 5120, { look: 'read', face: 'south' }), s(460, { face: 'south', move: 'startle', feeling: '😮' }), s(2600, { face: 'south', move: 'hops', feeling: '🤣' })],
      5: [s(boom + 200, { move: 'munch' }), s(460, { move: 'startle', feeling: '😱' }), s(1900, { face: 'west', feeling: '😤' }), s(shush - boom - 2560), s(1600, { move: 'hops', feeling: '🤫' }), s(1100, { feeling: '😌' }), s(900, { move: 'stretch', feeling: '😣' }), s(again - shush - 3600, { move: 'stretch', feeling: '🤧' }), s(620, { move: 'sneeze', feeling: '💥', puff: true }), s(1300, { move: 'shrink', feeling: '😳' }), s(1700, { move: 'giggle', feeling: '😅' })],
      1: all(200, 'west', '🙉'), 2: all(120, 'north', '🙉'), 3: all(160, 'north', '😱'), 4: all(240, 'west', '🙉'), 6: all(260, 'north', '😵'), 7: all(300, 'west', '🙉'), 8: all(320, 'north', '😱'), 9: all(380, 'east', '😮'), 10: all(400, 'north', '😆'), 11: all(420, 'west', 'oh'),
    },
    things: [
      ...[[46, 96, 62, 122], [78, 94, 84, 126], [20, 92, 44, 128]].map(([x, y, a, b], i): Thing => ({ emoji: ['📕', '📗', '📘'][i], at: [[boom + 300 + i * 240, x!, y!], [boom + 700 + i * 240, a!, b!], [boom + 860 + i * 240, a! + 3, b! - 6], [boom + 1000 + i * 240, a! + 5, b!], [boom + 5200, a! + 5, b!]] })),
      ...[[52, 196], [108, 180], [164, 196], [52, 258], [108, 276], [164, 258]].map(([x, y], i): Thing => ({ emoji: '📄', at: [[boom + 400 + i * 90, x!, y!], [boom + 1100 + i * 90, x! + 16, y! - 34], [boom + 2000 + i * 90, x! + 4, y! - 20], [boom + 2900 + i * 90, x! + 20, y! + 6]] })),
    ],
  };
};
// The old book opens by itself. Books fly in a ring under the ceiling until the librarian shuts it.
const spell = (): Scene => {
  const way: Point[] = [[108, 233], [134, 234], [138, 246], [146, 276], [126, 304], [130, 340], [166, 374]], shut = 5400 + lasts(walk(way, 40)) + 1300;
  const ring = (start: number, emoji: string, turns: number, from: number): Thing => ({ emoji, at: [[start, 188, 346], ...Array.from({ length: turns }, (_, i): [number, number, number] => { const a = from + (i * Math.PI) / 4; return [start + 900 + i * 560, 108 + 78 * Math.cos(a), 214 + 62 * Math.sin(a)]; }), [shut, 188, 346]] });
  const turns = Math.floor((shut - 4200) / 560) - 2;
  const amazed = (late: number, face: 'north' | 'south' | 'east' | 'west', sign: string): Step[] => [...until(shut + 200, at(3000 + late, [s(900, { look: 'stand', face, feeling: '👀' }), s(460, { look: 'stand', move: 'startle', feeling: '😮' }), s(2400, { look: 'stand', spin: true, feeling: sign }), s(1500, { look: 'stand', move: 'hops', feeling: '✨' })], { look: 'read' }), { look: 'stand', face: 'north', move: 'sway' }), s(700, { move: 'startle', feeling: 'oh' }), s(1700, { feeling: '😶' })];
  return {
    name: 'spell', dim: [2200, shut, 0.5], glow: [[188, 344, 44], [108, 214, 74]],
    cast: {
      11: [s(1300, { feeling: '📖' }), s(900, { move: 'startle', feeling: '✨', spark: true }), s(1500, { move: 'shiver', feeling: '😨' }), s(shut - 5200, { face: 'west', move: 'shrink', feeling: '😱' }), s(1500, { face: 'west', feeling: '🙏' }), s(1800, { face: 'west', move: 'shrink', feeling: '😅' })],
      5: [s(3400, { move: 'munch' }), s(900, { feeling: '👀' }), s(1100, { feeling: '😤' }), ...walk(way, 40), s(1300, { face: 'east', feeling: '🙄' }), s(700, { face: 'east', move: 'hop', feeling: '📕', puff: true }), s(1500, { face: 'east', move: 'hop', feeling: '🤫' }), ...walk([...way].reverse(), 36)],
      0: amazed(500, 'south', '📚'), 1: amazed(420, 'south', '🤩'), 2: amazed(360, 'south', '🤩'), 3: amazed(260, 'east', '😵‍💫'), 4: amazed(200, 'east', '🤩'), 6: amazed(160, 'east', '📚'), 7: amazed(60, 'south', '😵‍💫'), 8: amazed(100, 'east', '🤩'), 9: amazed(300, 'east', '🧙'), 10: amazed(200, 'east', '🤩'),
    },
    things: [ring(2600, '📕', turns, 0.9), ring(3100, '📘', turns, 1.9), ring(3600, '📗', turns, 2.9), ring(3400, '🐉', turns, 4.6)],
  };
};
// Come closer, it's story time. The whole room listens, and one after the other they fall asleep.
const story = (): Scene => {
  const near: Point[] = [[108, 294], [108, 302], [126, 304], [130, 340], [112, 370], [98, 356]], far: Point[] = [[48, 262], [48, 276], [72, 276], [92, 304], [92, 316], [56, 316]];
  const wake = 15_800;
  const sleepy = (first: Step[], nod: number, wait: Omit<Step, 'ms'> = {}): Step[] => [...until(nod, first, wait), s(1300, { ...wait, feeling: '🥱' }), s(wake - nod - 1300, { ...wait, move: 'nod', feeling: 'sleepy' }), s(520, { ...wait, move: 'startle', feeling: '🔔' })];
  const south = { face: 'west' } as const;
  return {
    name: 'story', dim: [1700, wake, 0.52], glow: [[44, 336, 52]],
    cast: {
      9: [s(1300, { look: 'stand', feeling: '📖' }), s(2200, { look: 'read' }), s(2200, { look: 'read', feeling: '🏰' }), s(2200, { look: 'read', move: 'wobble', feeling: '🐉' }), s(2200, { look: 'read', feeling: '🤴' }), s(2200, { look: 'read', feeling: '🌙' }), s(wake - 12_300, { look: 'read', feeling: '🤫' }), s(1500, { move: 'giggle', feeling: '😊' })],
      10: [...sleepy([s(3400, { move: 'hop', feeling: '🤩' }), s(2200, { feeling: '😮' }), s(2200, { move: 'shiver', feeling: '😱' }), s(1700, { move: 'hops', feeling: '👏' })], 10_400), s(1700, { feeling: '😊' })],
      8: [...sleepy([s(600, { feeling: '👂' }), ...walk(near, 40), s(2000, { ...south, feeling: '😮' })], 11_200, south), ...walk([...near].reverse(), 40)],
      6: [...sleepy([s(900, { feeling: '👂' }), ...walk(far, 40), s(2200, { face: 'south', feeling: '😱' })], 11_800, { face: 'south' }), ...walk([...far].reverse(), 40)],
      5: [...sleepy([s(3000, { feeling: '👂' }), s(3000, { face: 'west', move: 'sway' })], 9600), s(1700, { feeling: '😳' })],
      2: [...sleepy([s(3400)], 8600), s(1500, { feeling: '😅' })], 3: [...sleepy([s(3400, { face: 'south', feeling: '👂' })], 9000), s(1500, { feeling: '😅' })], 7: [...sleepy([s(3400, { face: 'south', feeling: '👂' })], 10_000), s(1500, { feeling: '😅' })], 4: [...sleepy([], 7600), s(1500, { feeling: '😅' })],
    },
    things: [{ emoji: '🏰', at: [[3600, 44, 308], [4200, 44, 296], [5700, 44, 294]] }, { emoji: '🐉', at: [[5700, 84, 300], [6900, 40, 288], [7900, 6, 300]] }, { emoji: '🤴', at: [[7900, 20, 300], [8900, 44, 294], [10_000, 64, 300]] }, { emoji: '🌙', at: [[10_100, 60, 304], [11_400, 46, 288], [13_600, 44, 284]] }],
  };
};

// An old round reading room. The desks stand in a ring around the librarian, who sees everything, and the books
// climb the walls all the way up to the gallery.
export const library: Place = {
  indoor: true, ground: '#5E3F1E', callers: ['📚', '✉️', '🍪', '📦'],
  floors: [tiles('library', 0, 0, 216, 56), tiles('oak', 0, 88, 216, 380), tiles('bedroom', 0, 314, 100, 154), floor('terrain.town.pale', 0, 440, 216, 28)],
  walls: [wall('library', 88)],
  strips: [run('wood', 2.4, [0, 54], [216, 54]), round('clay', 108, 232, 90, 74), round('stone', 108, 232, 83, 67), round('clay', 108, 232, 37, 27)],
  rugs: [inside('rug.long', 108, 144), inside('rug.town', 48, 376), inside('rug.runner', 134, 414), inside('rug.leaf', 188, 366)],
  pieces: [
    // The gallery upstairs
    ...[8, 40, 72, 104, 136, 168, 200].map((x, i) => inside(['bookshelf', 'case.walnut', 'shelf.blue'][i % 3]!, x, 46)),
    // The long wall of books
    ...[14, 46, 78].map((x, i) => inside(['bookshelf', 'shelf.blue', 'case.walnut'][i]!, x, 98)), ...[170, 202].map((x, i) => inside(['case.walnut', 'bookshelf'][i]!, x, 98)), inside('ladder', 34, 106), inside('map', 124, 82), inside('globe', 106, 104), inside('plant.tall', 146, 92),
    // Desks in a ring
    inside('reading.desk', 108, 186), inside('reading.desk', 108, 284), inside('study.left', 54, 204), inside('study.left', 54, 266), inside('study.right', 162, 204), inside('study.right', 162, 266), inside('workstation', 108, 248),
    // Shelves that stick out between the desks
    inside('bookshelf', 4, 196), inside('shelf.blue', 4, 246), inside('case.walnut', 212, 196), inside('bookshelf', 212, 246), inside('plant.big', 12, 296), inside('plant.big', 204, 296),
    // Stories on the carpet, and a very old book
    inside('armchair.tan', 28, 352), inside('teddy', 60, 338), inside('shelf.blue', 84, 340), ...divider(100, 322, 346), lamp(8, 344), cosy('books', 150, 340), inside('desk.checkout', 206, 420), inside('stool', 58, 360),
    put('citylight', 60, 468), put('citylight', 180, 468),
  ],
  food: [inside('telephone', 94, 233), inside('coffee', 58, 350)],
  life: [live('cuckoo', 150, 74), live('spellbook', 188, 358), live('cat', 134, 372), live('candle', 118, 236), live('wall-candle', 100, 82)],
  seats: [
    sit(30, 118, across, [[30, 128]], climb, browse),
    goes(sit(186, 116, across, [[186, 128]], browse, busy('🔍', '🤓')), leaf),
    goes(sit(108, 172, behind, [[132, 170], [134, 182]], pages, nodOff, dreamUp('📝')), map, leaf),
    goes(sit(48, 200, eastward, [[48, 214]], busy('🌍', '🤓'), pages, nodOff), leaf, ask),
    goes(sit(168, 200, westward, [[168, 214]], paperPlane, dreamUp('🧪'), pages), map, shelf),
    goes(sit(108, 233, behind, [[134, 234], [138, 246]], hush, inbox, wave), returns, shelf),
    goes(sit(48, 262, eastward, [[48, 276]], pages, enjoy('🍵'), nodOff), returns, ask),
    goes(sit(168, 262, westward, [[168, 276]], scroll, pages, busy('✏️', '😮')), shelf, map),
    goes(sit(108, 294, across, [[108, 302]], pages, dreamUp('💡'), paperPlane), ask, shelf),
    sit(28, 346, { look: 'read', face: 'south', tuck: 7 }, [[28, 362]], tell, pages),
    sit(74, 368, { look: 'sit', face: 'west' }, [[92, 372]], listen, busy('🧸', '😮')),
    goes(sit(188, 370, across, [[176, 374]], wonder, busy('🪄', '😮')), shelf),
  ],
  ways: [
    [[30, 128], [76, 130], [146, 130], [186, 128]], [[76, 112], [76, 130]], [[146, 112], [146, 130]],
    [[76, 130], [66, 172], [72, 214], [74, 246], [72, 276], [92, 304], [108, 302], [126, 304], [146, 276], [138, 246], [146, 214], [134, 182], [140, 150], [146, 130]], [[48, 214], [72, 214]], [[48, 276], [72, 276]], [[168, 214], [146, 214]], [[168, 276], [146, 276]], [[128, 254], [138, 246]],
    [[24, 262], [30, 280], [48, 276]], [[190, 262], [186, 280], [168, 276]], [[126, 304], [130, 340], [134, 400], [134, 480]], [[130, 340], [176, 374]], [[28, 362], [92, 372], [131, 360]],
  ],
  rhythm: { stay: [44, 100], pace: 28, up: 2, strangers: [18, 34] },
  passers: [
    { way: [[134, 480], [134, 400], [130, 340], [126, 304], [146, 276], [138, 252]], stops: { 5: () => [s(1700, { face: 'west', carry: '📚' }), s(1500, { face: 'west', move: 'nod', feeling: '🙏' })] }, pace: 30 },
    { way: [[134, 480], [134, 400], [130, 340], [126, 304], [146, 276], [138, 246], [146, 214], [134, 182], [146, 130], [146, 114]], stops: { 9: (random) => [s(4200 + random() * 3000, { face: 'north' }), s(1200, { feeling: '📖' })] }, pace: 26 },
  ],
  scenes: [sneeze, spell, story],
};
