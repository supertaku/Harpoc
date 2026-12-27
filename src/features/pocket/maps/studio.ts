import { divider, glass, goes, home as cosy, inside, lamp, live, patch, sit, tiles, trip, wall, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, call, dance, dreamUp, enjoy, humming, muted, pages, s, scroll, selfie, wave } from './acts';
import { at, drift, lasts, until, walk } from './direct';
import { pick, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const behind: Pose = { look: 'stand', face: 'south', tuck: 5 };

// A solo gets faster until somebody drops a stick.
const drum: Act = (random) => [
  s(800, { move: 'stretch' }), s(3400 + random() * 1500, { move: 'munch', feeling: 'music' }), s(2600, { move: 'hops', feeling: '🥁' }), s(1800, { move: 'shiver', feeling: '🔥' }),
  random() < 0.5 ? s(1300, { move: 'startle', feeling: '😳' }) : s(1300, { move: 'hop', feeling: '😎', spark: true }), s(2400 + random() * 1200, { move: 'munch' }),
];
const strum: Act = (random) => [
  s(1000, { feeling: '🎸' }), s(3600 + random() * 1500, { move: 'sway', feeling: 'music' }), s(1300, { move: 'startle', feeling: '⚡' }), s(2600 + random() * 1200, { face: 'east', move: 'wobble', feeling: '🎸' }), s(1500, { spin: true, move: 'hops', feeling: '🤘', spark: true }),
];
const sing: Act = (random) => [
  s(900, { move: 'sneeze', feeling: '🎤' }), s(3800 + random() * 1500, { move: 'sway', feeling: 'music' }), s(1700, { move: 'stretch', feeling: '🌟' }), ...(random() < 0.4 ? [s(1200, { move: 'shrink', feeling: '🤭' })] : []), s(3000 + random() * 1200, { move: 'sway', feeling: 'music' }), s(1000, { move: 'hop', feeling: '😊' }),
];
const mix: Act = (random) => [
  s(3400 + random() * 2000, { move: 'munch', feeling: '🎧' }), s(1200, { move: 'startle', feeling: '🙉' }), s(2800 + random() * 1500, { move: 'dig' }), s(1500, { move: 'hop', feeling: '👌' }),
];
const front = trip(78, 196, dance(0), selfie), water = trip(112, 300, () => [s(1500, { face: 'west', feeling: '🥤' }), s(1700, { face: 'west', move: 'munch' })], enjoy('🥤'));
const listen = trip(66, 298, () => [s(2600, { face: 'north', feeling: '👂' }), s(1700, { face: 'north', move: 'nod', feeling: '👌' })], dreamUp('🎵'));

// The lights go down, the whole building runs upstairs, and the last note comes with confetti.
const concert = (): Scene => {
  const start = 3600, last = 13_400;
  const plays = (sign: string, turn: number): Step[] => [s(1400, { feeling: '😤' }), s(start - 1400, { move: 'stretch', feeling: sign }), s(3000, { move: 'sway', feeling: 'music' }), s(1100, { spin: turn % 2 === 0, move: 'hops', feeling: '🔥' }), s(3000, { move: 'sway', feeling: 'music' }), s(last - start - 7100, { move: 'hops', feeling: '⚡' }), s(1200, { move: 'hop', feeling: '🤘', spark: true }), s(2600, { move: 'nod', feeling: '🙇' })];
  const crowd = (way: Point[], late: number): Step[] => [s(700 + late, { feeling: '🎟️' }), ...until(last - 700 - late, [...walk(way, 66), s(1500, { face: 'north', move: 'hops', feeling: '🤩' }), s(2800, { face: 'north', move: 'sway', feeling: 'music' }), s(2580, { face: 'north', move: 'bounce', feeling: '🙌' })], { face: 'north', move: 'hops', feeling: '🙌' }), s(2600 + late, { face: 'north', move: 'hops', feeling: '👏' }), ...walk([...way].reverse(), 46)];
  return {
    name: 'concert', dim: [1500, last + 1200, 0.6], glow: [[52, 112, 30], [108, 104, 40], [164, 108, 30], [108, 180, 36]],
    cast: {
      0: plays('🎸', 0), 1: plays('🥁', 1), 2: plays('🎹', 1), 3: plays('🎤', 2),
      4: crowd([[44, 184], [56, 206]], 0), 5: crowd([[174, 188], [160, 208]], 200), 11: crowd([[72, 372], [72, 380], [92, 380], [92, 318], [108, 300], [108, 232]], 100), 8: crowd([[34, 350], [34, 366], [72, 380], [92, 380], [92, 318], [108, 300], [108, 236], [78, 224]], 300), 10: crowd([[184, 350], [184, 366], [150, 372], [140, 330], [92, 330], [92, 318], [108, 300], [108, 236], [138, 226]], 1400),
      6: [s(1800, { move: 'dig', feeling: '🎚️' }), s(last - 1800, { move: 'munch', feeling: '🎧' }), s(2400, { move: 'hops', feeling: '👌' })], 9: at(start, [s(last - start, { move: 'sway', feeling: 'music' }), s(2000, { face: 'south', move: 'hops', feeling: '👏' })]),
    },
    things: [...drift(['🎵', '🎶'], [[52, 96], [164, 96], [108, 150], [60, 96], [156, 96], [100, 150], [52, 96], [164, 96], [116, 150]], start + 300, 900, 60), ...Array.from({ length: 14 }, (_, i): Thing => ({ emoji: i % 2 ? '🎊' : '✨', at: [[last + (i % 5) * 160, 16 + i * 14, 60], [last + 1300 + (i % 5) * 160, 22 + i * 14, 130 + (i % 3) * 18], [last + 2700 + (i % 5) * 160, 12 + i * 14, 214 + (i % 4) * 12]] }))],
  };
};
// Coffee meets mixing desk. In the silence afterwards they finally hear who was singing downstairs all along.
const spill = (): Scene => {
  const hush = 5200;
  const ears = (late: number, face: 'south' | 'north' | 'east' | 'west'): Step[] => [s(1900 + late, { move: 'sway', feeling: 'music' }), s(460, { move: 'startle', feeling: '⚡' }), s(1900 - late, { move: 'shrink', feeling: '🙉' }), s(1700, { face, feeling: 'what' }), s(1500, { face, feeling: '👂' }), s(3400, { face, move: 'sway', feeling: pick(Math.random, ['love', '🥹', '✨']) }), s(3200, { face, move: 'hops', feeling: '👏' })];
  return {
    name: 'spill', dim: [2300, 8600, 0.5], glow: [[172, 276, 46]],
    cast: {
      6: [s(900, { feeling: '☕' }), s(700, { move: 'wobble', feeling: '😮' }), s(500, { move: 'startle', feeling: '💥', puff: true, spark: true }), s(2400, { move: 'dig', feeling: '😱' }), s(1300, { move: 'shrink', feeling: '😭' }), s(1300, { face: 'east', feeling: '👂' }), s(900, { move: 'startle', feeling: '💡' }), s(3000, { move: 'dig', feeling: '🔴' }), s(2600, { move: 'hops', feeling: '💿', spark: true })],
      7: [s(hush, { move: 'sway', feeling: '🎧' }), s(3000, { move: 'sway', feeling: 'music' }), s(1000, { spin: true, feeling: 'music' }), s(2200, { move: 'stretch', feeling: '🌟' }), s(900, { move: 'startle', feeling: 'oh' }), s(2300, { move: 'shrink', feeling: '😳' })],
      0: ears(0, 'south'), 1: ears(120, 'south'), 2: ears(60, 'south'), 3: ears(40, 'south'), 4: ears(200, 'south'), 5: ears(240, 'south'), 8: ears(320, 'north'), 9: ears(360, 'east'), 10: ears(300, 'north'), 11: ears(400, 'north'),
    },
    things: [...[[8, 100], [208, 100], [60, 70], [152, 66]].map(([x, y], i): Thing => ({ emoji: '⚡', at: [[2200 + i * 90, x!, y!], [2800 + i * 90, x! + 4, y! - 12], [3800 + i * 90, x!, y! - 22]] })), ...drift(['🎶', '🎵'], [[172, 256], [184, 256], [166, 256], [178, 256], [170, 256]], hush + 200, 900, 110)],
  };
};
// "You there, with the good hair." A fan is pulled up on the catwalk, and it goes much better than planned.
const fan = (): Scene => {
  const up: Point[] = [[174, 188], [174, 200], [140, 210], [122, 204], [122, 188]], aside: Point[] = [[108, 184], [96, 180]], on = 3700 + lasts(walk(up, 44));
  const watch = (late: number): Step[] => at(on + 1500 + late, [s(1500, { feeling: '😬' }), s(3800, { move: 'sway', feeling: 'music' }), s(3000, { move: 'hops', feeling: '🙌' })], { move: 'sway' });
  return {
    name: 'fan', dim: [on, on + 9000, 0.46], glow: [[112, 176, 38]],
    cast: {
      3: [s(1700, { face: 'east', feeling: '👉' }), s(1700, { face: 'east', move: 'hops', feeling: '🫵' }), ...until(on + 1200 - 3400, walk(aside, 30), { face: 'east', feeling: '🎤' }), s(1900, { face: 'east', feeling: '😬' }), s(3800, { face: 'east', move: 'startle', feeling: '😮' }), s(3200, { face: 'east', move: 'hops', feeling: '👏' }), ...walk([...aside].reverse(), 30)],
      5: [s(1500, { move: 'hops', feeling: '🤩' }), s(700, { move: 'startle', feeling: '😱' }), s(1500, { move: 'shiver', feeling: '😳' }), ...walk(up, 44), s(1300, { move: 'shiver', feeling: '😰' }), s(1500, { move: 'sneeze', feeling: '🎤' }), s(2600, { move: 'sway', feeling: 'music' }), s(1100, { spin: true, feeling: '✨' }), s(2200, { move: 'stretch', feeling: '🌟', spark: true }), s(2000, { move: 'nod', feeling: '🥹' }), ...walk([...up].reverse(), 40, { carry: '🌹' }), s(2000, { move: 'hops', feeling: '🤩' })],
      4: watch(200), 0: watch(0), 1: watch(140), 2: watch(300), 11: at(on, [s(1500, { face: 'north', feeling: '👂' }), s(2400, { spin: true, feeling: 'music' }), s(2200, { move: 'hops', feeling: '👏' })]), 6: at(on + 3000, [s(3000, { move: 'dig', feeling: '🔴' }), s(1700, { move: 'hops', feeling: '👌' })], { move: 'munch' }),
    },
    things: [...drift(['🎵', '🎶'], [[116, 150], [126, 150], [112, 150], [122, 150]], on + 3000, 900, 60), { emoji: '🌹', at: [[on + 7600, 44, 190], [on + 8200, 80, 140], [on + 8900, 122, 186], [on + 9600, 122, 186]] }],
  };
};

// Tonight's stage has a catwalk right into the crowd. The songs are made behind the glass downstairs, and somebody is
// always asleep on the sofa.
export const studio: Place = {
  indoor: true, ground: '#ABA3B8', callers: ['🎟️', '🌹', '🍕', '📦'],
  floors: [tiles('velvet', 0, 0, 216, 56), tiles('booth', 0, 88, 216, 142), tiles('oak', 0, 260, 90, 54), tiles('checks', 126, 260, 90, 54), tiles('studio', 0, 310, 216, 158), tiles('studio', 90, 226, 36, 90)],
  walls: [wall('red', 88), wall('acoustic', 260, 0, 90), wall('studio', 260, 126, 90)],
  strips: [patch('wood', [16, 88], [200, 88], [200, 130], [130, 134], [130, 192], [122, 200], [94, 200], [86, 192], [86, 134], [16, 130])],
  rugs: [inside('rug.slate', 172, 308), inside('rug.red', 40, 372), inside('rug.round', 112, 372), inside('rug.green', 184, 372)],
  pieces: [
    // The stage
    inside('curtain.red', 22, 86), inside('curtain.red', 194, 86), cosy('lights', 72, 76), cosy('lights', 108, 72), cosy('lights', 144, 76), inside('drums.red', 108, 120), inside('keyboard', 164, 128), inside('speaker', 8, 130), inside('speaker', 208, 130), inside('microphone', 122, 184), inside('guitar.electric', 34, 104), inside('studio.light', 28, 150), inside('studio.light', 190, 150),
    // The control room
    inside('workstation.mic', 44, 296), inside('plant.tall', 8, 278), inside('office.chair', 76, 280), ...divider(90, 228, 286),
    // The recording booth
    ...divider(126, 228, 286), inside('microphone', 156, 292), inside('harp', 200, 276), inside('guitar', 140, 276),
    // Downstairs
    inside('sofa.wide', 34, 356), inside('piano', 112, 348), inside('armchair.tan', 184, 356), lamp(70, 348), inside('plant.big', 208, 344), inside('stool', 154, 358), inside('case', 208, 328), inside('palm', 76, 414), inside('sofa.red', 160, 420),
  ],
  glass: [glass(0, 292, 72, 20), glass(142, 292, 74, 20)],
  food: [inside('coffee', 26, 284), inside('coffee', 154, 348)],
  life: [live('amplifier', 60, 110), live('amplifier', 152, 100), live('screens', 46, 262), live('cat', 134, 366)],
  seats: [
    sit(52, 122, stand, [[52, 128]], strum, wave, humming),
    sit(108, 113, { look: 'stand', face: 'south', tuck: 9 }, [[108, 126]], drum, humming),
    sit(164, 115, behind, [[144, 122]], humming, busy('🎹', 'music')),
    sit(108, 184, stand, [[108, 188]], sing, wave),
    goes(sit(44, 184, { look: 'stand', face: 'north' }, [[44, 194]], dance(0), selfie, busy('🍿', '🤩')), water, front),
    goes(sit(174, 188, { look: 'stand', face: 'north' }, [[174, 200]], dance(2), selfie), water, front),
    sit(44, 282, behind, [[70, 282], [78, 302]], mix, muted, enjoy('☕')),
    sit(172, 288, stand, [[172, 302]], sing, humming),
    goes(sit(34, 350, { look: 'phone', face: 'south', tuck: 7 }, [[34, 366]], scroll, humming, enjoy('🍿')), listen, front),
    sit(112, 352, { look: 'stand', face: 'north' }, [[112, 364]], humming, dreamUp('🎼')),
    goes(sit(184, 350, { look: 'read', face: 'south', tuck: 7 }, [[184, 366]], pages, call, scroll), water),
    goes(sit(72, 372, stand, [[72, 380]], dance(1), dreamUp('💃')), front, listen),
  ],
  ways: [
    [[44, 194], [78, 210], [108, 214], [140, 210], [174, 200]], [[78, 196], [78, 210]], [[108, 214], [108, 300], [92, 318], [92, 380], [92, 480]], [[112, 300], [108, 300]], [[78, 302], [92, 318]], [[66, 298], [70, 316], [92, 318]], [[172, 302], [134, 312], [108, 300]], [[34, 366], [72, 380], [92, 380]], [[92, 380], [112, 364]], [[92, 330], [140, 330], [150, 372], [184, 366]],
  ],
  rhythm: { stay: [24, 60], pace: 36, up: 3, strangers: [9, 18] },
  passers: [
    { way: [[92, 480], [92, 318], [108, 300], [108, 214], [140, 210]], stops: { 4: (random) => [...dance(1)(random), s(1500, { face: 'north', move: 'hops', feeling: '👏' })] }, pace: 38 },
    { way: [[92, 480], [92, 318], [108, 300], [108, 214], [72, 208]], stops: { 4: (random) => [s(3200 + random() * 3000, { face: 'north', move: 'sway', feeling: 'music' }), s(1500, { look: 'phone', face: 'south', feeling: '🤳' })] }, pace: 34 },
  ],
  scenes: [concert, spill, fan],
};
