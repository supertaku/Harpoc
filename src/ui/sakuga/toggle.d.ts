import type { Pen } from './pen';

export type Paints = Record<'ink' | 'track' | 'pri' | 'soft' | 'lav' | 'deep' | 'line' | 'mark' | 'acc' | 'card', string>;
/** One flip: which way it goes, how far it is, and what makes this splash different from the last one. */
export type Flip = { on: boolean; f: number; seed: number; from: number; k?: number };
export function drawing(pen: Pen, paints: Paints, now: Flip, was: Flip | null): void;
/** Drawings a second. */
export const FPS: number;
/** The paper. The switch is centered at (150, 231.2) on it and 220 wide. */
export const FW: number, FH: number;
/** The last drawing each way. */
export const ON_END: number, OFF_END: number;
