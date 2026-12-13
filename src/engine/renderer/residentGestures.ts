import type { SimulatedResident } from '../simulation/types';

export type Gesture = 'wave' | 'nod' | 'sway' | 'sit' | 'book' | 'phone' | 'peek';
export type Reaction = 'talk' | 'heart' | 'question' | 'hello' | 'note' | 'blush' | 'sleep' | 'spark';

export function residentGesture(person: SimulatedResident, time: number): {
  pose?: Gesture; reaction?: Reaction; beat: number;
} {
  const { exchange, behavior } = person;
  if (behavior.kind === 'idle' && behavior.passage) return { beat: 0 };
  const seated = behavior.kind === 'idle' && behavior.seated;
  if (exchange) {
    const beat = time - exchange.start - (exchange.reply ? 620 : 0);
    if (beat >= 0 && beat < 1000) {
      const pose = exchange.kind === 'wave' ? 'wave' : exchange.kind === 'dance' ? 'sway' : 'nod';
      const reaction: Reaction = exchange.kind === 'chat' ? (exchange.reply ? 'blush' : 'talk')
        : exchange.kind === 'dance' ? 'note' : exchange.kind === 'wave' ? 'hello' : 'heart';
      return { pose: seated ? 'sit' : pose, reaction, beat };
    }
  }
  if (behavior.kind !== 'idle') return { beat: time };
  const { activity, remainingMs: left } = behavior;
  const beat = Math.max(0, 2200 - left);
  const moment = left < 2200 && left > 950;
  if (seated) return { pose: 'sit', reaction: moment ? 'sleep' : undefined, beat: time };
  switch (activity) {
    case 'wave': return { pose: beat < 1200 ? 'wave' : undefined, reaction: moment ? 'hello' : undefined, beat };
    case 'read': return { pose: 'book', beat: time };
    case 'wait': return { pose: behavior.meeting ? undefined : 'phone', beat: time };
    case 'picnic': return { pose: left > 2700 ? 'book' : undefined, reaction: moment ? 'heart' : undefined, beat: time };
    case 'watch': return { pose: moment ? 'peek' : undefined, reaction: moment ? 'question' : undefined, beat };
    case 'dance': return { pose: 'sway', reaction: moment ? 'note' : undefined, beat: left };
    case 'play': case 'pick': case 'tend':
      return { pose: moment ? 'nod' : undefined, reaction: moment ? 'spark' : undefined, beat };
    case 'snack': case 'wish':
      return { pose: moment ? 'nod' : undefined, reaction: moment ? 'heart' : undefined, beat };
    default: return { beat };
  }
}

/** All selected adult layers share the same cropped Generator grid. */
export function gestureFrame(pose: Gesture | undefined, west: boolean, beat: number) {
  const frame = Math.floor(beat / 180);
  switch (pose) {
    case 'sit': return { x: ((west ? 6 : 0) + frame % 6) * 16, y: 96, width: 16, height: 32 };
    case 'book': return { x: (frame % 12) * 16, y: 192, width: 16, height: 32 };
    case 'phone': return { x: (3 + frame % 6) * 16, y: 160, width: 16, height: 32 };
  }
}
