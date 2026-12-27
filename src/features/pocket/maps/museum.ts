import { divider, floor, goes, inside, live, put, round, run, sit, tiles, trip, wall, type Act, type Place, type Pose, type Scene } from './board';
import { busy, call, dreamUp, enjoy, lookAround, nodOff, pages, s, scroll, selfie, wave } from './acts';
import { at, lasts, sees, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };
const behind: Pose = { look: 'stand', face: 'south', tuck: 5 };

// Stands as still as the statue, for as long as it lasts.
const statue: Act = (random) => [
  s(1300, { feeling: '🤔' }), s(900, { face: 'south', move: 'stretch' }), s(5200 + random() * 2500, { face: 'south', feeling: '🗿' }), s(1600, { face: 'south', move: 'wobble', feeling: '😣' }), s(1500, { face: 'south', move: 'giggle', feeling: '😂' }),
];
const admire = (thought: string): Act => (random) => [
  s(3000 + random() * 2000), s(2000, { move: 'wobble', feeling: 'what' }), s(2600 + random() * 1500), s(1500, { face: 'south', move: 'hop', feeling: pick(random, [thought, 'love', '😮']) }),
];
const paint: Act = (random) => [
  s(1300, { feeling: '🤔' }), s(3400 + random() * 2000, { move: 'dig', feeling: '🎨' }), s(1200, { move: 'left' }), s(3000 + random() * 2000, { move: 'dig' }), s(1700, { face: 'south', move: 'hop', feeling: pick(random, ['😬', '🤩', '😅']), spark: true }),
];
// Nothing ever happens here, says the guard.
const guard: Act = (random) => [
  s(2400 + random() * 1500), s(2000, { move: 'stretch', feeling: '🥱' }), s(5600 + random() * 4000, { move: 'nod', feeling: 'sleepy' }), s(520, { move: 'startle', feeling: 'oh' }), s(900, { face: 'east', feeling: '👀' }), s(900, { face: 'west', feeling: '👀' }), s(1500, { feeling: '😌' }),
];
const roar: Act = (random) => [
  s(2200 + random() * 1500, { feeling: '🦖' }), s(520, { move: 'startle', feeling: '😱' }), s(1300, { move: 'shiver' }), s(1500, { face: 'south', move: 'hops', feeling: '😤' }), s(2400 + random() * 1500, { move: 'sway' }), s(1300, { face: 'south', move: 'giggle', feeling: pick(random, ['😂', '🤩']) }),
];
const stamp: Act = (random) => [s(2400 + random() * 1500, { move: 'munch' }), s(700, { move: 'hop', feeling: '🎟️', spark: true }), s(1300, { move: 'hops', feeling: '👋' }), s(2400 + random() * 1500, { move: 'munch' })];
// Everyone does the round: a long look, two steps back, on to the next one.
const look = (x: number, y: number, face: 'north' | 'west' | 'east', thought: string) =>
  trip(x, y, (random) => [s(3400 + random() * 2000, { face }), s(1300, { face, move: 'wobble', feeling: '🤔' }), s(2600, { face }), s(1300, { feeling: thought })]);
const lady = look(80, 116, 'north', '🙂'), wave1 = look(150, 116, 'north', '🌊'), bones = look(76, 262, 'east', '🦴'), jaw = look(142, 262, 'west', '😬'), dino = look(66, 366, 'north', '🦕');

// One finger on one bone. The siren goes, everybody freezes, and the guard puts it back when nobody looks.
const bone = (): Scene => {
  const round: Point[] = [[108, 185], [126, 184], [156, 170], [162, 208], [168, 246], [166, 268], [140, 300], [128, 308]];
  const there = 5200 + lasts(walk(round, 88)), fixed = there + 5200;
  const freeze = (late: number, face: 'south' | 'north' | 'east' | 'west'): Step[] => at(4300 + late, [s(460, { move: 'startle', feeling: '🚨' }), s(fixed - 4760 - late, { look: 'stand', face, feeling: '🗿' }), s(1600, { move: 'shrink', feeling: '😮‍💨' }), s(1500, { move: 'giggle', feeling: '😂' })]);
  return {
    name: 'bone', dim: [4300, fixed, 0.3],
    cast: {
      8: [s(1200, { feeling: '🤳' }), s(900, { feeling: '🤔' }), s(1500, { move: 'stretch', feeling: '👉' }), s(700, { move: 'startle', feeling: '🦴' }), s(there - 4300, { face: 'south', move: 'shiver', feeling: '😱' }), s(1500, { face: 'east', move: 'shrink', feeling: '😇' }), s(fixed - there - 1500, { face: 'east', feeling: '🙏' }), s(2400, { face: 'south', move: 'hops', feeling: '😮‍💨' })],
      4: [s(4300, { move: 'nod', feeling: 'sleepy' }), s(500, { move: 'startle', feeling: '🚨' }), s(400, { feeling: '😤' }), ...walk(round, 88), s(1500, { face: 'west', feeling: '🤨' }), s(1500, { face: 'west', move: 'dig', carry: '🦴' }), s(1300, { face: 'north', move: 'stretch', carry: '🦴' }), s(900, { face: 'south', feeling: '👀' }), s(1500, { move: 'hops', feeling: '👍' }), ...walk([...round].reverse(), 48)],
      0: freeze(200, 'west'), 1: freeze(150, 'south'), 2: freeze(260, 'south'), 5: freeze(100, 'east'), 6: freeze(120, 'south'), 7: freeze(60, 'south'), 9: freeze(240, 'north'), 10: freeze(180, 'east'), 11: freeze(300, 'west'),
      3: at(4300, [s(fixed - 4300, { face: 'south', feeling: '🗿' }), s(1700, { face: 'south', move: 'giggle', feeling: '😏' })]),
    },
    things: [{ emoji: '🦴', at: [[3600, 96, 246], [4300, 100, 288], [4600, 112, 300], [5000, 120, 306], [there + 1500, 120, 306]] }],
  };
};
// After closing time the lights go down, and the guard is almost sure that something moved.
const night = (): Scene => {
  const beat1: Point[] = [[108, 185], [126, 184], [126, 170], [60, 170], [56, 206], [44, 246], [50, 266], [76, 300]], beat2: Point[] = [[76, 300], [108, 306], [140, 300], [166, 268], [168, 246], [162, 208], [156, 170], [126, 170], [126, 184], [108, 185]];
  const first = 2600 + lasts(walk(beat1, 34)), second = first + 2700, end = second + lasts(walk(beat2, 52)) + 600;
  const plays = (hush: number, sign: string): Step[] => [s(2200, { feeling: '🌙' }), s(Math.max(200, hush - 2200), { move: 'giggle', feeling: sign }), s(3000, { look: 'stand', face: 'south', feeling: '🗿' }), s(Math.max(200, end - hush - 3000), { move: 'sway', feeling: 'music' }), s(1500, { feeling: '😇' })];
  return {
    name: 'night', dim: [500, end, 0.68], glow: [[108, 236, 62], [24, 180, 24], [44, 330, 40]],
    cast: {
      4: [s(1500, { feeling: '🌙' }), s(1100, { feeling: '🔦' }), ...walk(beat1, 34, { carry: '🔦' }), s(1100, { face: 'north', carry: '🔦', feeling: 'what' }), s(460, { face: 'north', move: 'startle', carry: '🔦', feeling: '👻' }), s(1140, { face: 'south', move: 'shiver', carry: '🔦', feeling: '😱' }), ...walk(beat2, 52, { carry: '🔦' }), s(1800, { move: 'nod', feeling: '😮‍💨' })],
      3: plays(5200, '🤫'), 6: plays(7200, '🤭'), 8: plays(second, '😆'), 7: plays(second + 2600, '🤫'), 5: plays(second + 3600, '🤭'), 1: plays(4000, '🤫'), 9: plays(first, '🦖'), 10: plays(first + 900, '😆'), 2: plays(second + 4800, '🤫'), 0: plays(6400, '🎨'), 11: [s(2000, { feeling: '🔑' }), s(end - 2000, { move: 'nod', feeling: 'sleepy' }), s(1500, { move: 'startle', feeling: 'oh' })],
    },
    things: [{ emoji: '👻', at: [[3600, 20, 170], [5600, 70, 200], [first, 90, 250], [first + 1500, 150, 230], [first + 3400, 200, 170], [first + 4600, 226, 150]] }, { emoji: '🦖', at: [[second + 400, -14, 322], [second + 2600, 70, 318], [second + 5200, 120, 344], [second + 7600, 232, 330]] }],
  };
};
// Follow the flag. The tour is one person long when it starts, and rather longer when it ends.
const tour = (): Scene => {
  const loop: Point[] = [[130, 366], [108, 306], [140, 300], [166, 268], [168, 246], [162, 208], [156, 170], [126, 170], [60, 170], [56, 206], [44, 246], [50, 266], [76, 300], [100, 304], [118, 326], [130, 352]];
  const lead: Point[] = [[178, 334], [156, 334], [150, 366], [130, 366]], pace = 40, start = 2600 + lasts(walk(lead, pace));
  const long = loop.map((_, i) => loop.slice(0, i + 1).reduce((sum, [x, y], k) => (k ? sum + Math.hypot(x - loop[k - 1]![0], y - loop[k - 1]![1]) : 0), 0));
  const point = (d: number): Point => { const i = Math.max(1, long.findIndex((l) => l >= d)), part = (d - long[i - 1]!) / (long[i]! - long[i - 1]!), [x, y] = loop[i - 1]!, [p, q] = loop[i]!; return [x + (p - x) * part, y + (q - y) * part]; };
  const between = (d: number, e: number): Point[] => [point(d), ...loop.filter((_, i) => long[i]! > d + 1 && long[i]! < e - 1), point(e)];
  // Everyone halts together: once for the bones, once for the lady with the smile
  const halts = [[long[3]!, 2600, 'west', '😮'], [long[8]!, 2200, 'north', '🖼️'], [long.at(-1)!, 0, 'south', '']] as const;
  const passes = (d: number, behind = 0) => start + ((d + behind) / pace) * 1000 + halts.reduce((sum, [h, ms]) => (d + behind > h + 1 ? sum + ms : sum), 0);
  const along = (from: number, behind: number): Step[] => {
    let d = from;
    return halts.flatMap(([h, ms, face, feeling]) => { if (h - behind <= d) return []; const steps = [...walk(between(d, h - behind), pace), ...(ms ? [s(ms, { face, feeling })] : [])]; d = h - behind; return steps; });
  };
  const joins = (home: Point[], index: number, place: number, back: Point[]): Step[] => {
    const behind = place * 25, from = long[index]!, way = [...home, loop[index]!];
    return [...at(passes(from, behind) - lasts(walk(way, pace)) - 900, [s(900, { feeling: '👀' }), ...walk(way, pace)], { move: 'sway' }), ...along(from, behind), s(2600, { face: 'south', move: 'hops', feeling: '👏' }), ...walk([point(long.at(-1)! - behind), ...back], 48)];
  };
  return {
    name: 'tour',
    cast: {
      11: [s(1300, { feeling: '🚩' }), s(1300, { move: 'hops', feeling: '📣' }), ...walk(lead, pace, { carry: '🚩' }), ...along(0, 0).map((step) => ({ ...step, carry: '🚩' })), s(3000, { face: 'north', move: 'nod', feeling: '🙇', carry: '🚩' }), ...walk([[130, 352], [150, 366], [156, 334], [178, 334]], 40)],
      10: joins([[84, 362], [92, 372]], 0, 1, [[130, 366], [92, 372], [84, 362]]),
      8: joins([[108, 298]], 1, 2, [[108, 298]]),
      7: joins([[180, 258], [172, 268]], 3, 3, [[108, 306], [140, 300], [166, 268], [172, 268], [180, 258]]),
      3: joins([[38, 194], [44, 206]], 9, 4, [[50, 266], [44, 246], [44, 206], [38, 194]]),
      4: at(start + 6000, [s(2200, { feeling: '👮' }), s(1500, { move: 'nod', feeling: '👍' })]), 5: sees(passes(long[5]!), 'west', '👀', '😊'), 1: sees(passes(long[7]!), 'south', '👀', '😆'), 9: sees(passes(0), 'east', '👀', '😂'),
    },
  };
};

// A great hall built around one enormous skeleton. Paintings hang along the top, treasures stand in the niches at the
// sides, and the dinosaurs wait next to the ticket desk.
export const museum: Place = {
  indoor: true, ground: '#D8D2D6', callers: ['🎟️', '📦', '🏺', '✉️'],
  floors: [
    floor('terrain.town.pale', 0, 0, 216, 56), tiles('library', 0, 88, 216, 56), tiles('marble', 0, 144, 216, 324), tiles('museum', 0, 300, 98, 90), floor('terrain.town.pale', 0, 424, 216, 44),
  ],
  walls: [wall('red', 88), wall('museum', 176, 0, 46), wall('museum', 176, 170, 46), wall('blue', 302, 0, 98)],
  strips: [round('clay', 108, 246, 64, 44), round('sand', 108, 246, 60, 40), run('stone', 1.6, [0, 424], [216, 424])],
  rugs: [inside('rug.runner', 88, 142), inside('rug.runner', 134, 142), inside('rug.runner', 134, 410), inside('rug.runner', 182, 410)],
  pieces: [
    put('hedge', 30, 56), put('hedge', 62, 56), put('hedge', 152, 56), put('hedge', 184, 56), put('prop.streetlamp.city', 108, 58),
    // Paintings
    inside('painting.landscape', 12, 82), inside('painting.lady', 80, 92), inside('painting.abstract', 112, 82), inside('painting.wave', 150, 84), inside('painting.stars', 194, 86), inside('easel', 20, 122), inside('museum.bench', 178, 130), inside('rope', 80, 112), inside('plant.tall', 208, 106),
    // The niches
    inside('statue', 20, 188), inside('museum.vase.pink', 196, 188), inside('museum.vase', 196, 246), inside('artifact', 20, 248), ...divider(46, 144, 184), ...divider(170, 144, 184),
    // The skeleton
    inside('skeleton', 108, 264), inside('rope', 142, 290), inside('museum.sign', 66, 214), inside('museum.sign', 152, 214),
    // Dinosaurs, and the way in
    inside('dinosaur', 46, 354), ...divider(98, 270, 330), inside('desk.register', 178, 356), inside('sideboard', 200, 356), inside('palm', 206, 318), inside('butterflies', 128, 326), put('topiary', 100, 430), put('topiary', 206, 430),
  ],
  food: [inside('telephone', 206, 336)],
  life: [live('camera', 164, 82), live('camera', 36, 170), live('camera', 92, 298), live('cuckoo', 128, 74)],
  seats: [
    sit(38, 120, { look: 'stand', face: 'west' }, [[42, 134]], paint, dreamUp('🖼️')),
    goes(sit(118, 122, across, [[118, 136]], admire('😌'), selfie), dino, wave1),
    goes(sit(178, 124, { look: 'phone', face: 'south', tuck: 6 }, [[178, 138]], scroll, nodOff, pages), jaw, lady),
    goes(sit(38, 194, { look: 'stand', face: 'west' }, [[44, 206]], statue, admire('🗿')), lady, bones),
    sit(108, 185, stand, [[126, 184]], guard, wave),
    goes(sit(178, 196, { look: 'stand', face: 'east' }, [[172, 208]], admire('🏺'), busy('🔍', '🤓')), wave1, jaw),
    goes(sit(36, 256, { look: 'stand', face: 'west' }, [[44, 266]], admire('⚱️'), busy('📓', '🤓')), bones, dino),
    goes(sit(180, 258, { look: 'stand', face: 'east' }, [[172, 268]], selfie, admire('🏺')), jaw, wave1),
    sit(108, 298, across, [[108, 306]], roar, selfie, lookAround),
    goes(sit(28, 372, across, [[34, 380]], admire('🦕'), roar), bones, lady),
    goes(sit(84, 362, { look: 'stand', face: 'west' }, [[92, 372]], roar, enjoy('🍦')), dino, bones),
    sit(178, 334, behind, [[156, 334], [150, 366]], stamp, call, wave),
  ],
  ways: [
    [[42, 134], [80, 136], [118, 136], [150, 138], [178, 138]], [[80, 116], [80, 136]], [[150, 116], [150, 138]], [[80, 136], [60, 170], [56, 206], [44, 206]], [[56, 206], [44, 246], [50, 266], [44, 266]], [[150, 138], [156, 170], [162, 208], [172, 208]], [[162, 208], [168, 246], [166, 268], [172, 268]],
    [[50, 266], [76, 300], [108, 306], [140, 300], [166, 268]], [[76, 262], [50, 266]], [[142, 262], [166, 268]], [[118, 136], [126, 170], [156, 170]], [[126, 170], [60, 170]], [[126, 184], [126, 170]], [[108, 306], [126, 330], [130, 366], [134, 400], [158, 480]], [[130, 366], [92, 372], [66, 378], [34, 380]], [[66, 366], [66, 378]], [[130, 366], [150, 366]],
  ],
  rhythm: { stay: [16, 44], pace: 24, up: 4, strangers: [8, 16] },
  passers: [
    // Tickets first, then once around
    { way: [[158, 480], [134, 400], [150, 366], [130, 366], [108, 306], [140, 300], [166, 268], [168, 246], [162, 208], [156, 170], [150, 138], [118, 136], [80, 136], [60, 170], [56, 206], [44, 246], [50, 266], [76, 300], [126, 330], [134, 400], [158, 480]], stops: { 2: () => [s(1500, { face: 'east', feeling: '🎟️' }), s(900, { face: 'east', move: 'hops' })], 4: () => [s(2600, { face: 'north', feeling: '😮' })], 12: () => [s(2600, { face: 'north' })] }, pace: 26 },
    { way: [[158, 480], [134, 400], [150, 366]], stops: { 2: () => [s(2200, { face: 'east', feeling: '🗺️' }), s(1500, { face: 'east', move: 'giggle' })] }, pace: 34 },
  ],
  scenes: [bone, night, tour],
};
