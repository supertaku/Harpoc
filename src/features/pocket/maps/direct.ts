import type { Direction } from '../../../contracts/world';
import type { Step } from '../steps';
import type { Point } from '../strips';
import { s } from './acts';
import { spot, type Thing } from './board';

// What a director needs: walks that take exactly as long as they are far, and cues that keep everyone in time.
type Loose = Omit<Step, 'ms'>;
/** Walks from the first point to the last one, in picture pixels. */
export const walk = (points: Point[], pace = 46, step: Loose = {}): Step[] =>
  points.slice(1).map(([x, y], i) => ({ ...step, ms: Math.max(80, Math.round((Math.hypot(x - points[i]![0], y - points[i]![1]) / pace) * 1000)), look: 'walk', to: spot(x, y) }));
export const lasts = (steps: Step[]) => steps.reduce((sum, { ms }) => sum + ms, 0);
/** There, something to do, and the same way back. */
export const errand = (points: Point[], there: Step[], pace = 46, going: Loose = {}, coming: Loose = {}): Step[] =>
  [...walk(points, pace, going), ...there, ...walk([...points].reverse(), pace, coming)];
/** Carries on calmly until it is their turn. */
export const at = (ms: number, steps: Step[], waiting: Loose = {}): Step[] => (ms > 0 ? [s(ms, waiting), ...steps] : steps);
/** Does this, then waits for the next cue. */
export const until = (ms: number, steps: Step[], waiting: Loose = {}): Step[] => (ms > lasts(steps) ? [...steps, s(ms - lasts(steps), waiting)] : steps);
/** Turns to look, sees it, and has an opinion about it. */
export const sees = (ms: number, face: Direction, first = '👀', then = '😂', waiting: Loose = {}): Step[] =>
  at(ms, [s(800, { look: 'stand', face, feeling: first }), s(460, { look: 'stand', face, move: 'startle' }), s(1700, { look: 'stand', face, move: 'giggle', feeling: then })], waiting);
export const claps = (ms: number, face: Direction = 'south', feeling = '👏', long = 2800, waiting: Loose = {}): Step[] =>
  at(ms, [s(long, { look: 'stand', face, move: 'hops', feeling })], waiting);
/** Small things that float up, one after the other: notes, hearts, smoke. */
export const drift = (signs: string[], from: Point[], start: number, gap: number, height = 74): Thing[] => from.map(([x, y], i) => {
  const ms = start + i * gap, side = i % 2 ? 11 : -11;
  return { emoji: signs[i % signs.length]!, at: [[ms, x, y], [ms + 1200, x + side, y - height / 2], [ms + 2400, x + side / 3, y - height]] };
});
