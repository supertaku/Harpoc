import { gate, building, flow, goes, line, live, meadowFloor, patch, put, run, sit, spot, trip, type Act, type Place, type Pose, type Scene, type Thing } from './board';
import { busy, call, enjoy, humming, s, scroll, selfie, wave, workout } from './acts';
import { at, claps, until, walk } from './direct';
import { pick, times, type Step } from '../steps';
import type { Point } from '../strips';

const stand: Pose = { look: 'stand', face: 'south' };
const across: Pose = { look: 'stand', face: 'north' };
const crowd: Pose = { look: 'stand', face: 'south', tuck: 6 };

const cheer: Act = (random) => [
  s(2400 + random() * 1800, { feeling: '🍿' }), s(1650, { move: 'hops', feeling: pick(random, ['📣', '👏', '🎉']) }), s(2400 + random() * 1800, { move: 'sway' }), s(1300, { move: 'shrink', feeling: pick(random, ['😱', '🙈', '😤']) }), s(1650, { move: 'hops', feeling: '👏' }),
];
// Runs in, jumps, and scores about half the time.
const shoot = (home: Point, hoop: Point): Act => (random) => {
  const face = hoop[0] > home[0] ? 'east' : 'west', goal = random() < 0.5;
  return [
    s(1650, { face, move: 'hops', feeling: '🏀' }), s(700, { look: 'walk', to: spot(...hoop), rush: true, feeling: '🏀' }), s(340, { face, move: 'hop', feeling: '🏀' }), s(700, { face: 'north', feeling: goal ? '🗑️' : 'oh' }),
    goal ? s(1650, { spin: true, move: 'hops', feeling: '🎉', spark: true }) : s(1500, { move: 'shrink', feeling: '🤷' }), s(1100, { look: 'walk', to: spot(...home) }), s(900, { move: 'hop', feeling: '😌' }),
  ];
};
const pass = (face: 'east' | 'west' | 'north'): Act => (random) => [
  ...times(3, (): Step[] => [s(340, { face, move: 'hop', feeling: '🏀' }), s(1180, { face })]),
  random() < 0.5 ? s(1300, { face, move: 'sneeze', feeling: '😵' }) : s(1300, { spin: true, feeling: '😎' }), s(1200, { face, move: 'giggle', feeling: '😆' }),
];
// Low, arms out, and always looking the wrong way.
const guard: Act = (random) => [...times(3, (i): Step[] => [s(500, { move: i % 2 ? 'left' : 'right' }), s(900, { move: 'shrink' })]), s(1500, { spin: true, feeling: '👀' }), s(1300 + random() * 900, { move: 'giggle', feeling: pick(random, ['😅', '💪', '🥵']) })];
const skate: Act = (random) => [
  s(1300, { face: 'east', to: spot(92, 362), rush: true, feeling: '🛹' }), s(340, { move: 'hop' }), s(1500, { face: 'west', to: spot(28, 366), rush: true, feeling: '🛹' }), s(340, { move: 'hop' }), s(700, { face: 'east', to: spot(56, 366), rush: true }),
  random() < 0.45 ? s(1500, { move: 'flop', feeling: '😵', puff: true }) : s(1500, { spin: true, move: 'hops', feeling: '🤟', spark: true }),
];
const whistle: Act = (random) => [s(3400 + random() * 2000, { feeling: '👀' }), s(700, { move: 'hop', feeling: '📣' }), s(1500, { face: pick(random, ['east', 'west']), move: 'hops', feeling: '✋' }), s(2600 + random() * 1500, { move: 'munch', feeling: '📋' })];
const water = trip(100, 296, () => [s(2600, { face: 'north', move: 'munch', feeling: '💧' }), s(1300, { move: 'stretch', feeling: '😮‍💨' })]);
const dogs = trip(166, 352, () => [s(1700, { face: 'north', feeling: '🌭' }), s(1300, { face: 'north', move: 'hops', feeling: '😋' })], () => [s(5200, { move: 'munch', feeling: '🌭' }), s(1300, { move: 'giggle', feeling: '😌' })]);

const east: Point = [176, 170];
type Leg = [number, Point];
const flight = (...legs: Leg[]): Thing['at'] => legs.flatMap(([ms, [x, y]], i): Thing['at'] => { const last = legs[i - 1]; return last && Math.hypot(x - last[1][0], y - last[1][1]) > 24 ? [[(ms + last[0]) / 2, (x + last[1][0]) / 2, Math.min(y, last[1][1]) - 24], [ms, x, y]] : [[ms, x, y]]; });
// Three seconds, one point down, and the ball goes through every pair of hands on the court.
const buzzer = (): Scene => {
  const shot = 7600, drop = shot + 1900, party = drop + 300;
  const jump = (steps: Step[], way?: Point[]): Step[] => [...until(party, steps, { move: 'shiver', feeling: '😬' }), ...(way ? walk(way, 84) : []), s(3000, { look: 'stand', face: 'south', move: 'bounce', feeling: '🎉', spark: true }), ...(way ? walk([...way].reverse(), 50) : []), s(1200, { move: 'giggle', feeling: '😮‍💨' })];
  const fan = (late: number): Step[] => [s(1500 + late, { feeling: '⏰' }), s(shot - 1500 - late, { move: 'hops', feeling: '📣' }), s(drop - shot, { move: 'shrink', feeling: '🙏' }), s(3600, { move: 'bounce', feeling: '🎉' }), s(1200, { move: 'sway' })];
  return {
    name: 'buzzer',
    cast: {
      4: jump([s(1300, { face: 'east', move: 'hops' }), s(500, { face: 'east', move: 'sneeze' }), s(1800, { face: 'east' }), ...walk([[70, 180], [96, 194]], 40)], [[96, 194], [110, 206]]).concat(walk([[96, 194], [70, 180]], 40)),
      5: jump([s(2300, { face: 'west', feeling: '👋' }), s(900, { face: 'south', move: 'hop' }), s(700, { face: 'south', move: 'sneeze' })], [[110, 164], [116, 190]]),
      8: jump([s(3400, { face: 'east', move: 'hops', feeling: '👋' }), s(800, { face: 'east', move: 'hop' }), s(700, { face: 'east', move: 'sneeze' })], [[80, 246], [104, 226]]),
      7: [s(4500, { face: 'west', feeling: '🙌' }), s(500, { face: 'west', move: 'hop' }), s(1400, { face: 'north', move: 'hops' }), s(shot - 6400, { face: 'north', move: 'shrink', feeling: '😤' }), s(600, { face: 'north', move: 'startle' }), s(drop - shot - 600, { face: 'north', feeling: '🤞' }), s(3600, { move: 'bounce', feeling: '🏆', spark: true }), s(1300, { spin: true, feeling: '😎' })],
      6: [s(4700, { move: 'left' }), ...walk([[152, 186], [140, 218]], 60), s(shot - 6000, { face: 'west', move: 'hops', feeling: '✋' }), s(drop - shot + 700, { face: 'north', feeling: '😨' }), s(2200, { look: 'stand', move: 'flop', feeling: '😵' }), ...walk([[140, 218], [152, 186]], 36)],
      3: [s(1200, { move: 'hops', feeling: '3️⃣' }), s(shot - 2600, { feeling: '⏱️' }), s(1400, { move: 'hops', feeling: '📣' }), s(drop - shot, { feeling: '👀' }), s(2600, { move: 'hops', feeling: '🙌' })], 9: jump([s(2000, { feeling: '😬' })]), 0: fan(0), 1: fan(300), 2: fan(600), 10: at(shot, [s(drop - shot, { feeling: '👀' }), s(3000, { face: 'north', move: 'hops', feeling: '👏' })]), 11: at(shot, [s(drop - shot, { look: 'stand', face: 'north', feeling: '👀' }), s(2600, { look: 'stand', face: 'north', move: 'hops', feeling: '🤟' })]),
    },
    things: [{ emoji: '🏀', at: flight([200, [80, 166]], [1300, [80, 162]], [2300, [110, 150]], [3300, [110, 152]], [4200, [82, 230]], [4900, [84, 230]], [5700, [128, 224]], [shot, [130, 218]], [drop - 300, [177, 158]], [drop, east], [drop + 500, [178, 212]], [drop + 1300, [186, 206]], [drop + 1700, [190, 214]]) }],
  };
};
// It starts in the corner of the stands, runs round the court and comes back faster.
const wave3 = (): Scene => {
  const order: [number, number][] = [[0, 0], [1, 420], [2, 840], [3, 1300], [6, 1750], [10, 2400], [7, 2500], [11, 3100], [8, 3000], [9, 3400], [4, 3800], [5, 4100]];
  const rounds = [2200, 7000, 11_000];
  return {
    name: 'the wave',
    cast: Object.fromEntries(order.map(([seat, late]) => {
      const steps: Step[] = seat === 0 ? [s(900, { feeling: '😏' }), s(1300, { move: 'hops', feeling: '📣' })] : [];
      let now = seat === 0 ? 2200 : 0;
      rounds.forEach((round, r) => { const cue = round + late * (1 - r * 0.24); if (cue > now) steps.push(s(cue - now, r ? { feeling: r > 1 ? undefined : '👀' } : {})); steps.push(s(420, { look: 'stand', face: 'south', move: 'startle', feeling: '🙌' }), s(700, { look: 'stand', face: 'south', move: 'shrink' })); now = cue + 1120; });
      return [seat, [...steps, s(16_200 - now), s(1700, { move: 'hops', feeling: '👏' })]];
    })),
    things: [],
  };
};
// Two real dunks, three judges, and somebody from the bench who throws it with both hands from down there.
const contest = (): Scene => {
  const score = (from: number, marks: [string, string, string], i: number): Step[] => at(from, [s(2200, { look: 'stand', move: 'hop', feeling: marks[i] })]);
  const first = 1500, second = 6700, third = 11_900, last = third + 4300;
  const judge = (i: number): Step[] => [...until(second + 2300, score(first + 2300, [['9️⃣', '8️⃣', '9️⃣'], ['7️⃣', '8️⃣', '6️⃣'], ['🔟', '🔟', '🔟']][0] as [string, string, string], i), { feeling: '👀' }), s(2200, { move: 'hop', feeling: ['7️⃣', '8️⃣', '6️⃣'][i] }), s(last - second - 4500, { feeling: i ? '🤔' : '😏' }), s(3400, { move: 'bounce', feeling: '🔟', spark: true })];
  const dunk = (when: number, home: Point, spin: boolean): Step[] => at(when - 1400, [s(1400, { face: 'east', move: 'hops', feeling: '😤' }), ...walk([home, [146, 206], [166, 212]], 120), s(620, { look: 'stand', face: 'east', to: spot(174, 196), spin, move: 'hop' }), s(420, { look: 'stand', face: 'east', to: spot(170, 214), puff: true }), s(1500, { look: 'stand', move: 'hops', feeling: spin ? '😵‍💫' : '😎' }), ...walk([[170, 214], [146, 210], home], 64)]);
  const ball = (when: number, home: Point): Thing => ({ emoji: '🏀', at: [[when - 1400, home[0], home[1] - 14], [when, home[0] + 6, home[1] - 14], [when + 700, 150, 190], [when + 1300, 174, 158], [when + 1700, 177, 206], [when + 2400, 188, 200], [when + 2900, 190, 212]] });
  return {
    name: 'dunk contest',
    cast: {
      0: judge(0), 1: judge(1), 2: judge(2), 5: dunk(first, [110, 164], false), 8: dunk(second, [80, 246], true),
      9: [s(third - 1400, { feeling: '👀' }), s(900, { feeling: '✋' }), s(500, { look: 'stand', move: 'hop' }), s(1500, { look: 'stand', face: 'north', move: 'dig', feeling: '🏀' }), s(620, { look: 'stand', face: 'north', move: 'startle' }), s(last - third - 2120, { look: 'stand', face: 'north', feeling: '🙏' }), s(3400, { look: 'stand', move: 'bounce', feeling: '😱', spark: true }), s(1700, { move: 'giggle', feeling: '😎' })],
      4: [s(third + 1700, { face: 'east', feeling: '👏' }), s(last - third - 1700, { face: 'north', feeling: '👀' }), s(3000, { move: 'bounce', feeling: '🤯' })], 6: [s(third + 1700, { face: 'south', feeling: '👏' }), s(last - third - 1700, { face: 'north', feeling: '👀' }), s(1700, { move: 'flop', feeling: '🤯' }), s(1500, { move: 'hops', feeling: '👏' })], 7: [s(third + 1700, { face: 'north' }), s(last - third - 1700, { face: 'north', feeling: '👀' }), s(3000, { face: 'west', move: 'hops', feeling: '🙇' })],
      3: [s(first - 700), s(1500, { feeling: '📣' }), s(second - first - 1500, { feeling: '👀' }), s(1500, { feeling: '📣' }), s(third - second - 1500, { feeling: '👀' }), s(last - third, { face: 'west', move: 'giggle', feeling: '😏' }), s(3200, { move: 'bounce', feeling: '😱' })], 10: claps(last, 'west', '🤯'), 11: claps(last + 200, 'north', '🤯'),
    },
    things: [ball(first, [110, 164]), ball(second, [80, 246]), { emoji: '🏀', at: [[third - 300, 46, 276], [third + 1500, 46, 282], [third + 2700, 100, 70], [last - 200, 174, 150], [last, 177, 172], [last + 700, 178, 214], [last + 1500, 184, 208], [last + 2100, 188, 214]] }],
  };
};

// Saturday's game: full stands under the big sign, five players on the clay, a bench that never gets called, and skaters
// who couldn't care less.
export const hoops: Place = {
  ground: '#8AC8AC', path: '#FFE0C7', callers: ['🏆', '🥤', '🏀', '🌭'],
  floors: [meadowFloor],
  strips: [
    patch('path', [-6, 78], [222, 78], [222, 126], [-6, 126]), patch('track', [4, 124], [212, 124], [212, 270], [4, 270]), patch('clay', [10, 130], [206, 130], [206, 264], [10, 264]),
    patch('track', [10, 180], [52, 180], [52, 226], [10, 226]), patch('track', [164, 180], [206, 180], [206, 226], [164, 226]), run('track', 1.6, [10, 130], [206, 130], [206, 264], [10, 264], [10, 130]), run('track', 1.6, [108, 130], [108, 264]),
    run('track', 1.6, ...Array.from({ length: 33 }, (_, i): Point => [108 + 24 * Math.cos((Math.PI * i) / 16), 202 + 24 * Math.sin((Math.PI * i) / 16)])),
    ...([[10, 1], [206, -1]] as const).map(([x, side]) => run('track', 1.6, ...Array.from({ length: 17 }, (_, i): Point => [x + side * 62 * Math.cos((i / 16 - 0.5) * Math.PI), 203 + 50 * Math.sin((i / 16 - 0.5) * Math.PI)]))),
    ...gate(104), flow('path', 22, [-10, 344], [30, 362], [96, 358], [136, 366], [232, 368]), flow('path', 10, [96, 358], [104, 400], [104, 480]), flow('path', 9, [-10, 292], [90, 300], [118, 330], [130, 362]),
  ],
  rugs: [put('stands', 34, 118), put('stands', 98, 118)],
  pieces: [
    building('flats', 60, 74), building('gym', 196, 74), put('posterblue', 176, 100), ...line('stadium', 120, [0, 136]), put('sodas', 206, 114),
    put('hoopwest', 26, 214), put('hoopeast', 190, 214), put('basketball', 128, 258), put('basketball', 186, 252),
    put('seats', 44, 304), put('seats', 22, 304), put('bucket', 74, 302), put('elm', 2, 344), put('bush', 120, 294),
    put('truck', 174, 342), put('table', 130, 330), put('bin', 206, 346), put('cone', 22, 352), put('cone', 94, 348), put('conelet', 60, 352), put('hedgegreen', 84, 382), put('hedgegreen', 20, 386), ...line('elm', 440, [72, 150, 206]), ...line('oakwide', 470, [128, 184]),
  ],
  life: [live('drinking', 96, 292), live('pigeon', 72, 322), live('butterflyred', 152, 286)],
  seats: [
    goes(sit(26, 102, crowd, [[4, 104], [4, 124]], cheer, scroll), dogs),
    goes(sit(66, 110, crowd, [[66, 124]], cheer, call), dogs),
    goes(sit(108, 102, crowd, [[136, 106], [136, 124]], cheer, selfie), dogs),
    sit(168, 118, stand, [[168, 124]], whistle, busy('📋', '⏱️')),
    goes(sit(70, 180, { look: 'stand', face: 'east' }, [[70, 200]], pass('east'), shoot([70, 180], [46, 196]), guard), water),
    goes(sit(110, 164, stand, [[110, 182]], pass('west'), guard, wave), water),
    goes(sit(152, 186, { look: 'stand', face: 'west' }, [[152, 206]], guard, shoot([152, 186], [172, 198])), water),
    goes(sit(126, 240, across, [[130, 262]], pass('north'), shoot([126, 240], [168, 216]), guard), water),
    goes(sit(80, 246, { look: 'stand', face: 'east' }, [[80, 262]], pass('east'), guard, workout), water),
    goes(sit(34, 299, { ...stand, tuck: 5 }, [[60, 312]], busy('🥱', '👏'), scroll, cheer), dogs),
    sit(146, 356, { look: 'stand', face: 'east' }, [[146, 366]], enjoy('🌭'), enjoy('🥤'), humming),
    goes(sit(56, 366, stand, [[56, 362]], skate, selfie), dogs),
  ],
  ways: [
    [[-16, 124], [4, 124], [66, 124], [136, 124], [168, 124], [232, 124]], [[70, 200], [80, 262], [100, 276], [130, 262], [152, 206]], [[110, 182], [110, 210], [100, 276], [100, 296]], [[100, 276], [118, 330], [130, 362]], [[-16, 292], [60, 312], [90, 304], [100, 296]], [[-16, 344], [30, 362], [96, 358], [130, 362], [232, 368]], [[96, 358], [104, 400], [104, 480]], [[166, 352], [166, 366]], [[4, 124], [6, 274], [8, 298]],
  ],
  rhythm: { stay: [18, 46], pace: 52, up: 3, strangers: [5, 11] },
  passers: [
    { way: [[232, 368], [130, 362], [96, 358], [30, 362], [-16, 344]], pace: 96 },
    { way: [[104, 480], [104, 400], [130, 362], [166, 366], [232, 368]], stops: { 3: () => [s(1500, { face: 'north', feeling: '🌭' }), s(1300, { face: 'north', move: 'hops', feeling: '😋' })] }, pace: 44 },
    { way: [[-16, 344], [30, 362], [96, 358], [130, 362], [232, 368]], pace: 58 },
    { way: [[232, 124], [168, 124], [136, 124], [66, 124], [-16, 124]], stops: { 3: () => [s(1700, { face: 'south', feeling: '👀' })] }, pace: 44 },
  ],
  scenes: [buzzer, wave3, contest],
};
