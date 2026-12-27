import { divider, flip, floor, glass, goes, home, inside, lamp, live, put, run, sit, tiles, trip, wall, type Act, type Place, type Pose, type Scene } from './board';
import { brew, busy, call, deadline, dreamUp, enjoy, fixing, inbox, muted, nodOff, numbers, pages, paperPlane, present, s, scroll, wave, whirl } from './acts';
import { at, lasts, walk } from './direct';
import type { Step } from '../steps';
import type { Point } from '../strips';

const behind: Pose = { look: 'stand', face: 'south', tuck: 5 };
// On the near side of a table, with their back to us.
const across: Pose = { look: 'stand', face: 'north' };

// People here sit still for a long time. What gets them up is coffee, the printer, a book, or the boss.
const sipping: Act = (random) => [s(1400, { feeling: '😌' }), s(5200 + random() * 2500, { move: 'munch', food: 'coffee' }), s(1200, { move: 'hop', feeling: '⚡' })];
const coffee = trip(168, 350, (random) => [...brew(random), s(900, { carry: '☕', feeling: '😌' })], sipping);
const printer = trip(98, 128, (random) => [
  s(2200, { face: 'north', feeling: '🖨️' }), s(1300, { face: 'north', feeling: '🤔' }), ...(random() < 0.5 ? [s(1600, { face: 'north', move: 'dig', feeling: '💢' }), s(700, { move: 'startle', feeling: '💥' })] : []), s(1300, { move: 'hops', feeling: '📄' }),
], pages);
const boss = trip(60, 134, () => [
  s(1600, { face: 'west', move: 'shiver', feeling: '😰' }), s(2400, { face: 'west', feeling: '💬' }), s(1500, { face: 'west', move: 'hops', feeling: '😮‍💨' }),
], dreamUp('💪'));
const books = trip(154, 236, () => [s(2600, { face: 'north', feeling: '🤔' }), s(1500, { move: 'hop', feeling: '📕' })], pages);
const board = trip(38, 228, () => [s(3600, { face: 'north', move: 'giggle', feeling: '✏️' }), s(1300, { face: 'north', feeling: '🤨' }), s(1700, { face: 'north', move: 'hops', feeling: '💡' })]);
const rounds = trip(150, 180, () => [s(2200, { face: 'north', feeling: '👀' }), s(1500, { move: 'nod', feeling: '👍' })], numbers);

const works: Step = { ms: 1600, move: 'munch' };
// Somebody carries a cake through the whole office in the dark, and only one person doesn't know why.
const birthday = (): Scene => {
  const cake = walk([[150, 366], [122, 366], [121, 314], [127, 298], [133, 268], [133, 200], [140, 178], [168, 172]], 60, { carry: '🎂' });
  const there = lasts(cake) + 900;
  const visit: Point[] = [[38, 110], [62, 110], [60, 134], [62, 178], [96, 177]];
  const cheer = (late = 0) => [s(1500 + late, { move: 'hops', feeling: '🎉', spark: true }), s(2600, { move: 'hops', feeling: '👏' }), s(1200, { feeling: '😋' }), s(4200, { move: 'munch', feeling: '🍰' })];
  const hush = (after: number) => at(after, [s(1500, { feeling: '🤫' }), s(there - after - 1500, { move: 'shrink', feeling: '🙈' }), s(420, { look: 'stand', move: 'startle', feeling: '🥳' }), s(4300, { move: 'sway', feeling: 'music' }), ...cheer()], { move: 'munch' });
  return {
    name: 'birthday', dim: [2600, there + 4800, 0.62], glow: [[150, 128, 58]],
    cast: {
      0: at(there - 3000, [...walk(visit, 52), s(3000, { face: 'east', move: 'sway', feeling: 'music' }), s(2800, { face: 'east', move: 'hops', feeling: '👏' }), ...walk([...visit].reverse(), 46), s(1500, { feeling: '😊' })], works),
      1: at(2700, [s(there - 2700, { feeling: 'what' }), s(520, { move: 'startle', feeling: '😱' }), s(1700, { move: 'shiver', feeling: '🥹' }), s(1900, { move: 'nod', feeling: '🙏' }), s(620, { move: 'sneeze', feeling: '💨', puff: true }), s(1500, { move: 'hops', feeling: '🥳', spark: true }), s(1300, { spin: true, feeling: 'love' }), s(4200, { move: 'munch', feeling: '🍰' })], { move: 'munch' }),
      2: hush(500), 3: hush(900), 4: hush(1300),
      8: at(there, [s(1500, { feeling: '👀' }), s(3300, { look: 'stand', move: 'sway', feeling: 'music' }), s(2600, { look: 'stand', move: 'hops', feeling: '👏' })]),
      10: [s(700, { carry: '🎂', feeling: '🤫' }), ...cake, s(4900, { face: 'north', move: 'sway', carry: '🎂', feeling: 'music' }), s(2600, { face: 'north', move: 'hops', feeling: '👏' }), ...walk([[168, 172], [140, 178], [133, 200], [133, 268], [127, 298], [121, 314], [122, 366], [150, 366]], 48)],
      11: [s(1600, { feeling: '🤫' }), s(2400, { move: 'giggle', feeling: '😆' })],
    },
    things: [{ emoji: '🎈', at: [[there + 4900, 134, 120], [there + 8800, 140, 30]] }, { emoji: '🎈', at: [[there + 5300, 168, 118], [there + 9400, 160, 26]] }],
  };
};
// A dull chart, a doubtful boss at the door, and then the slide nobody saw coming.
const pitch = (): Scene => {
  const visit: Point[] = [[38, 110], [62, 110], [60, 134], [62, 178], [106, 175], [140, 175], [133, 200], [133, 268], [127, 298], [97, 310], [97, 296], [62, 300]];
  const comes = lasts(walk(visit, 70)), wow = comes + 2600;
  return {
    name: 'pitch',
    cast: {
      0: [s(800, { feeling: '⌚' }), ...walk(visit, 70), s(1800, { face: 'north', feeling: '🤨' }), s(700, { face: 'north', move: 'startle', feeling: '😮' }), s(3400, { face: 'north', move: 'hops', feeling: '👏' }), ...walk([...visit].reverse(), 50)],
      5: [s(2600, { feeling: '📊' }), s(1600, { face: 'west', move: 'sway' }), s(wow - 4200, { move: 'shiver', feeling: '📉' }), s(700, { move: 'startle', feeling: '💡' }), s(3000, { move: 'hops', feeling: '🚀', spark: true }), s(1700, { move: 'nod', feeling: '🙇' }), s(1600, { spin: true, feeling: '🥳' })],
      6: [s(1500, { feeling: '🥱' }), s(wow - 1100, { move: 'nod', feeling: 'sleepy' }), s(600, { move: 'startle', feeling: 'oh' }), s(3300, { move: 'hops', feeling: '👏' }), s(1500, { move: 'giggle', feeling: '😅' })],
      7: [s(1900, { feeling: '🤔' }), s(wow - 1900, { move: 'munch', feeling: '✏️' }), s(900, { move: 'startle', feeling: '🤩' }), s(3300, { move: 'hops', feeling: '👏', spark: true })],
      9: at(wow + 700, [s(2000, { face: 'north', feeling: '👀' }), s(1400, { feeling: '👍' })]),
    },
    things: [{ emoji: '🚀', at: [[wow + 700, 62, 236], [wow + 1300, 64, 214], [wow + 2500, 74, 60]] }],
  };
};
// Every screen goes blank at once. One person knows which box to hit.
const offline = (): Scene => {
  const run: Point[] = [[203, 138], [203, 167], [140, 175], [106, 175], [98, 128]];
  const there = 2500 + lasts(walk(run, 92)), fixed = there + 3500;
  const lost = (late: number, ...rest: Step[]) => [s(300 + late, { move: 'munch' }), s(520, { move: 'startle', feeling: '📵' }), ...rest, s(Math.max(200, fixed - 820 - late - lasts(rest)), { move: 'shiver', feeling: '😰' }), s(520, { move: 'startle', feeling: '📶' }), s(2600, { move: 'hops', feeling: '🎉', spark: true }), s(3000, { move: 'munch' })];
  return {
    name: 'offline', dim: [350, 1000, 0.4],
    cast: {
      0: lost(500, s(2600, { look: 'phone', face: 'south', move: 'munch', feeling: '📞' })), 1: lost(0, s(1500, { face: 'east', feeling: 'what' }), s(1500, { move: 'shrink', feeling: '😱' })), 2: lost(120, s(1500, { face: 'west', feeling: 'what' })),
      3: lost(260, s(2400, { look: 'stand', spin: true, feeling: '😵‍💫' })), 9: lost(380, s(2200, { feeling: '🙃' })), 6: lost(700), 7: lost(620, s(2000, { feeling: '🤷' })),
      4: [s(300, { move: 'munch' }), s(520, { move: 'startle', feeling: '📵' }), s(1680, { feeling: '😏' }), ...walk(run, 92), s(1500, { face: 'north', move: 'dig', feeling: '🔧' }), s(900, { face: 'north', feeling: '🤔' }), s(620, { face: 'west', move: 'sneeze', feeling: '👊' }), s(480, { move: 'startle', feeling: '⚡', spark: true }), s(2200, { move: 'hops', feeling: '😎' }), ...walk([...run].reverse(), 46)],
    },
  };
};

// The top floor of a small company. The boss has the corner, everyone else shares one long table by the windows, a
// glass meeting room stands in the middle, and the coffee machine is where they all end up.
export const office: Place = {
  indoor: true, ground: '#C6D3DE', callers: ['✉️', '📦', '🍕', '🎂'],
  floors: [
    floor('terrain.town.pale', 0, 0, 216, 56), floor('terrain.road.asphalt', 0, 12, 216, 32),
    tiles('office', 0, 56, 216, 352), tiles('library', 0, 88, 80, 80), tiles('bedroom', 0, 214, 122, 94), tiles('home', 146, 204, 70, 80), tiles('kitchen', 128, 322, 88, 86),
    floor('terrain.town.pale', 0, 430, 216, 38), tiles('office', 0, 408, 216, 22),
  ],
  strips: [run('stone', 1.4, [0, 12], [216, 12]), run('stone', 1.4, [0, 44], [216, 44]), run('stone', 1.4, [4, 28], [212, 28])],
  walls: [wall('library', 88, 0, 80), wall('office', 88, 80, 136), wall('blue', 214, 0, 122), wall('brick', 322, 128, 88)],
  rugs: [inside('rug.tall', 40, 164), inside('rug.green', 182, 278), inside('rug.slate', 38, 388), inside('rug.runner', 78, 428)],
  pieces: [
    // Outside, along the street the windows look out on
    put('hedge', 90, 56), put('hedge', 122, 56), put('hedge', 154, 56), put('hedge', 58, 56), put('hedge', 26, 56), put('hedge', 186, 56), put('hedge', 214, 56),
    // The corner office
    inside('bookshelf', 15, 98), inside('plant.big', 66, 101), inside('globe', 56, 122), inside('workstation', 40, 125), ...divider(80, 56, 160), inside('armchair.tan', 14, 150),
    // One long table by the windows
    inside('curtain.open', 126, 85), inside('curtain.open', 172, 85), inside('noticeboard', 149, 78), inside('plant.tall', 208, 100), inside('coffee.machine', 112, 98),
    flip(inside('table.beige', 126, 154)), inside('table.beige', 174, 154),
    // The meeting room
    inside('whiteboard', 24, 222), inside('map', 98, 212), inside('meeting.table', 62, 272), ...divider(122, 182, 226),
    // A quiet corner between the bookcases
    inside('bookshelf', 200, 220), inside('case.walnut', 170, 218), inside('sofa.red', 182, 252), inside('stool', 157, 258), lamp(210, 256), home('fern', 204, 292),
    // Reception
    inside('workstation', 38, 358), inside('plant.big', 9, 342), inside('armchair.grey', 100, 352),
    // The kitchen
    inside('fridge', 138, 336), inside('kitchen.shelf', 166, 314), inside('window.plain', 200, 312), inside('cafe.cups', 168, 336), inside('coffee.machine', 192, 335), inside('sideboard', 207, 338),
    // The front of the building
    put('hedge', 18, 446), put('hedge', 48, 446), put('hedge', 126, 446), put('hedge', 158, 446), put('hedge', 190, 446), put('topiary', 66, 452), put('topiary', 104, 452),
  ],
  glass: [
    glass(0, 146, 46, 22), glass(120, 222, 3, 86), glass(0, 286, 82, 22), glass(112, 286, 11, 22), glass(0, 408, 62, 22), glass(94, 408, 122, 22),
  ],
  food: [inside('coffee', 124, 134), inside('donuts', 172, 136), inside('donuts', 48, 258), inside('coffee', 76, 260), inside('fruit', 208, 326), inside('coffee', 157, 248)],
  life: [live('computer', 56, 117), live('computer', 146, 128), live('computer', 158, 130), live('cuckoo', 200, 78), live('server', 92, 108), live('coffee', 192, 318)],
  traffic: [{ y: 40, cars: ['taxi', 'carblue', 'bus', 'carred', 'van'] }],
  seats: [
    goes(sit(38, 110, behind, [[62, 110], [62, 150]], call, numbers, nodOff), rounds),
    goes(sit(126, 110, behind, [[106, 110], [106, 174]], inbox, busy('💡', '😂'), whirl), coffee, printer),
    goes(sit(172, 110, behind, [[190, 110], [190, 168]], deadline, enjoy('🍪'), muted), printer, coffee, boss),
    goes(sit(130, 171, across, [[130, 176]], busy('📈', '😮'), paperPlane, enjoy('☕')), books, coffee),
    goes(sit(203, 138, { look: 'seat', face: 'west' }, [[203, 167]], fixing, inbox, nodOff), coffee, books),
    goes(sit(62, 243, behind, [[88, 238], [90, 224]], present, dreamUp('🚀'), busy('👏', '✋')), board),
    goes(sit(20, 266, { look: 'seat', face: 'east' }, [[20, 281], [97, 281]], numbers, nodOff, busy('✏️', '😆')), board, coffee),
    goes(sit(104, 262, { look: 'seat', face: 'west' }, [[101, 280]], paperPlane, muted, enjoy('🍩')), printer, board),
    goes(sit(182, 246, { look: 'read', face: 'south', tuck: 7 }, [[182, 264]], pages, scroll, enjoy('☕')), books, coffee),
    sit(38, 343, behind, [[70, 344], [76, 362]], call, wave, inbox),
    sit(150, 366, { look: 'seat', face: 'east' }, [[150, 374]], enjoy('☕'), busy('😆', '🤫'), scroll),
    sit(187, 361, { look: 'seat', face: 'west' }, [[187, 374]], enjoy('🥪'), busy('😂', '😮'), wave),
  ],
  ways: [
    [[60, 134], [62, 178], [106, 175], [140, 175], [190, 168], [203, 167]], [[98, 128], [106, 175]], [[140, 175], [133, 200], [133, 268], [127, 298], [121, 314], [122, 366], [168, 374], [187, 374]],
    [[133, 268], [182, 268]], [[154, 236], [133, 240]], [[38, 228], [90, 224], [97, 281], [97, 310], [121, 314]], [[97, 310], [76, 330], [76, 400], [78, 440], [78, 480]], [[168, 350], [168, 374]],
  ],
  rhythm: { stay: [38, 90], pace: 44, up: 2, strangers: [16, 30] },
  passers: [
    // The post, a guest who waits in the chair, and somebody who is late
    { way: [[78, 480], [78, 400], [62, 374]], stops: { 2: () => [s(900, { face: 'north', carry: '📦' }), s(1300, { face: 'north', move: 'hops', feeling: '👋' })] } },
    { way: [[78, 480], [76, 400], [100, 358]], stops: { 2: (random) => [{ ms: 9000 + random() * 5000, look: 'phone', face: 'south' }, s(1200, { feeling: '⌚' })] }, pace: 34 },
    { way: [[78, 480], [76, 330], [97, 310], [121, 314], [133, 268], [133, 200], [106, 175]], stops: { 6: () => [s(1200, { move: 'giggle', feeling: '😮‍💨' })] }, pace: 74 },
  ],
  scenes: [birthday, pitch, offline],
};
